import "server-only";
import type { Content, FunctionCall } from "@google/genai";
import { formatScore } from "@/lib/documents";
import { generateWithRetry } from "@/lib/gemini";
import type { School } from "@/lib/mock-data";
import { listScholarshipsBySchool, type Scholarship } from "@/lib/scholarship-store";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { supabaseAuth } from "@/lib/supabase-auth";

// Scholarship suggestions using Gemini FUNCTION CALLING.
// The code has no rules about "which scholarship suits whom". Gemini receives the student's scores, the list of schools
// whose minimum scores they meet (computed in lib/school-match.ts) and a `lookup_scholarships` tool;
// Gemini itself decides which schools to look up and which scholarships fit.
// The code does only 2 things: runs the tool when Gemini calls it (reading the `scholarships` table), and drops suggestions
// that are not in the lookup results (in case the AI invents a scholarship).
// Only scores are sent to Gemini, NEVER the name, date of birth or document number.

export interface ScholarshipInput {
  gpa: number;
  ielts: { overall: number; listening: number; reading: number; writing: number; speaking: number };
  passedSchools: School[];
}

export interface ScholarshipSuggestion {
  summary: string;
  suggestions: { scholarship: Scholarship; reason: string }[];
  /** Schools Gemini chose to look up, in the order the tool was called. */
  lookedUp: string[];
}

const TOOL_NAME = "lookup_scholarships";
const MAX_ROUNDS = 4;

const outputSchema = {
  type: "object",
  properties: {
    summary: { type: "string", description: "A 1-2 sentence summary for the student, in English, addressing them as 'you'." },
    suggestions: {
      type: "array",
      description: "Suggested scholarships, taken only from the lookup tool's results. Empty if none fits.",
      items: {
        type: "object",
        properties: {
          scholarshipName: { type: "string", description: "Scholarship name, copied exactly from the lookup result." },
          reason: { type: "string", description: "Why it fits, comparing the requirement with the student's scores." },
        },
        required: ["scholarshipName", "reason"],
      },
    },
  },
  required: ["summary", "suggestions"],
};

async function runSuggestion(input: ScholarshipInput): Promise<ScholarshipSuggestion> {
  const schoolsByName = new Map(input.passedSchools.map((s) => [s.name, s]));
  const { ielts } = input;

  const tools = [
    {
      functionDeclarations: [
        {
          name: TOOL_NAME,
          description:
            "Looks up the scholarships of ONE school: scholarship name, minimum requirements (GPA on a 10-point scale, IELTS; null means not required) and award.",
          parametersJsonSchema: {
            type: "object",
            properties: {
              school_name: {
                type: "string",
                enum: [...schoolsByName.keys()],
                description: "Name of the school to look up, chosen from the schools whose minimum scores the student meets.",
              },
            },
            required: ["school_name"],
          },
        },
      ],
    },
  ];

  const contents: Content[] = [
    {
      role: "user",
      parts: [
        {
          text: `You are a scholarship advisor at FlyHigh.
Student profile (extracted from documents and already validated):
- Overall GPA: ${formatScore(input.gpa)} / 10
- IELTS: overall ${formatScore(ielts.overall)} (Listening ${formatScore(ielts.listening)}, Reading ${formatScore(ielts.reading)}, Writing ${formatScore(ielts.writing)}, Speaking ${formatScore(ielts.speaking)})
Schools whose minimum scores the student meets: ${[...schoolsByName.keys()].join(", ")}.

Use the ${TOOL_NAME} tool to look up scholarships for the schools you think are relevant, then suggest the ones the student is eligible for.
The student has only met minimum scores: never say or imply that they have been admitted to a school or awarded a scholarship.
Rely only on the lookup results, do not use outside knowledge and do not invent scholarships. Write in English, without Markdown.`,
        },
      ],
    },
  ];

  const found = new Map<string, Scholarship>(); // scholarship name -> real data from the database
  const lookedUp: string[] = [];

  for (let round = 0; round < MAX_ROUNDS; round++) {
    const response = await generateWithRetry({
      contents,
      config: { tools, responseMimeType: "application/json", responseJsonSchema: outputSchema, temperature: 0 },
    });
    const calls: FunctionCall[] = response.functionCalls ?? [];

    if (calls.length === 0) {
      const raw = JSON.parse(response.text ?? "{}") as {
        summary?: unknown;
        suggestions?: { scholarshipName?: unknown; reason?: unknown }[];
      };
      const suggestions = (Array.isArray(raw.suggestions) ? raw.suggestions : []).flatMap((s) => {
        // Keep only scholarships that exist in the lookup results; the award and requirements shown come from the database, not the AI.
        const scholarship = typeof s?.scholarshipName === "string" ? found.get(s.scholarshipName.trim()) : undefined;
        return scholarship ? [{ scholarship, reason: typeof s.reason === "string" ? s.reason : "" }] : [];
      });
      const unique = suggestions.filter((s, i) => suggestions.findIndex((x) => x.scholarship.id === s.scholarship.id) === i);
      return { summary: typeof raw.summary === "string" ? raw.summary : "", suggestions: unique, lookedUp };
    }

    // Keep the model's turn as is (it includes the thought signature Gemini 3 needs), then send the tool results.
    const modelTurn = response.candidates?.[0]?.content;
    if (modelTurn) contents.push(modelTurn);
    const parts = await Promise.all(
      calls.map(async (call) => {
        const name = typeof call.args?.school_name === "string" ? call.args.school_name : "";
        const school = schoolsByName.get(name);
        let result: unknown;
        if (call.name !== TOOL_NAME || !school) {
          result = { error: "This school is not in the list of schools whose minimum scores the student meets." };
        } else {
          lookedUp.push(school.name);
          const scholarships = await listScholarshipsBySchool(school.id);
          scholarships.forEach((s) => found.set(s.name, s));
          result = {
            school: school.name,
            scholarships: scholarships.map((s) => ({
              name: s.name,
              min_gpa: s.minGpa,
              min_ielts: s.minIelts,
              award: s.support,
            })),
          };
        }
        return { functionResponse: { id: call.id, name: call.name, response: { result } } };
      }),
    );
    contents.push({ role: "user", parts });
  }

  throw new Error("Gemini called the tool too many times without giving an answer.");
}

/**
 * Suggests scholarships for a profile and saves them in `student_profiles` (private). If the input has not changed,
 * the saved result is reused without calling Gemini. Note: editing `scholarships` does not refresh old suggestions.
 */
export async function getScholarshipSuggestion(profileId: string, input: ScholarshipInput): Promise<ScholarshipSuggestion> {
  const key = JSON.stringify({
    gpa: input.gpa,
    ielts: input.ielts,
    schools: input.passedSchools.map((s) => s.id).sort(),
  });

  // Read as the signed-in user (RLS), write with the secret key. See lib/student-store.ts.
  const { data: cached, error } = await (await supabaseAuth())
    .from("student_profiles")
    .select("scholarship_key, scholarship_suggestion")
    .eq("id", profileId)
    .maybeSingle();
  if (error) throw error;
  if (cached?.scholarship_key === key && cached.scholarship_suggestion) {
    return cached.scholarship_suggestion as unknown as ScholarshipSuggestion;
  }

  const suggestion = await runSuggestion(input);
  const { error: saveError } = await supabaseAdmin()
    .from("student_profiles")
    .update({
      scholarship_key: key,
      scholarship_suggestion: JSON.parse(JSON.stringify(suggestion)),
      scholarship_suggested_at: new Date().toISOString(),
    })
    .eq("id", profileId);
  if (saveError) console.error("Supabase error:", saveError); // still show the suggestion even if it was not saved
  return suggestion;
}
