/** The prompts on the shelf. {{variables}} are filled in on the Compare tab, [blanks] by hand. */

export const kinds = ["Write", "Learn", "Work", "Code", "Every day"] as const;
export type Kind = (typeof kinds)[number];

export interface ShelfPrompt {
  id: string;
  name: string;
  kind: Kind;
  text: string;
}

export const shelf: ShelfPrompt[] = [
  { id: "polite-no", name: "A polite no", kind: "Write", text: "Write a reply that says no to the request in <message>. Thank them in one sentence, give one honest reason, and offer one alternative if there is one. At most 80 words, warm and clear, so that they do not ask again.\n\n<message>\n{{message}}\n</message>" },
  { id: "shorten", name: "Half as long", kind: "Write", text: "Cut the text in <text> to half its length. Keep every fact, name and number. Keep the voice of the writer. Remove repetition first, then adjectives, then examples. Answer with the shortened text only.\n\n<text>\n{{text}}\n</text>" },
  { id: "proofread", name: "Proofread, nothing else", kind: "Write", text: "Correct spelling, grammar and punctuation in <text>. Do not change the wording or the style. Then list every correction as “before -> after”. If there is nothing to correct, say so.\n\n<text>\n{{text}}\n</text>" },
  { id: "complaint", name: "A complaint that works", kind: "Write", text: "Write an email to {{company}} about this problem: {{problem}}. I want {{solution}} by {{date}}. State what happened in order, ask for one thing, and name the date. At most 120 words, firm and polite, no threats." },
  { id: "titles", name: "Ten titles", kind: "Write", text: "Suggest 10 titles for the text in <text>. At most 8 words each. Five say plainly what it is about, five make a reader curious without promising more than the text gives. Mark the two you would pick and say why in one sentence.\n\n<text>\n{{text}}\n</text>" },

  { id: "explain", name: "Explain it to me", kind: "Learn", text: "Explain {{topic}} to someone who knows {{what they know}}. Start with one everyday example. Then the idea in at most 5 sentences, without jargon. End with the mistake that beginners make most often." },
  { id: "quiz", name: "Quiz me", kind: "Learn", text: "Ask me 5 questions about {{topic}}, one at a time, from easy to hard. Wait for my answer each time. Say whether it is right and give the reason in one or two sentences. After the fifth, tell me which part to study again." },
  { id: "study-plan", name: "Study plan", kind: "Learn", text: "Make a study plan for {{exam or skill}}. I have {{number}} weeks and {{hours}} hours a week. I already know {{what I know}}. Answer as a table with the columns week, topic, exercise and how I can tell that I am ready to go on." },
  { id: "flashcards", name: "Flash cards", kind: "Learn", text: "Turn the notes in <notes> into 15 flash cards. Each card asks for one fact. Answer as a table with the columns question and answer, at most 20 words per cell. Use only what stands in the notes.\n\n<notes>\n{{notes}}\n</notes>" },
  { id: "language", name: "Talk with me", kind: "Learn", text: "Talk with me in {{language}} at level {{A1 to C2}} about {{topic}}. Use at most 2 sentences each time and end with a question. When I make a mistake, answer first, then show the corrected sentence and the rule in one line in English." },

  { id: "meeting", name: "Notes to tasks", kind: "Work", text: "Read the meeting notes in <notes>. List 1. decisions, 2. tasks as a table with the columns task, person and date, 3. open questions. Use only what stands in the notes. When a person or a date is missing, write “open”.\n\n<notes>\n{{notes}}\n</notes>" },
  { id: "summary", name: "Summary for the boss", kind: "Work", text: "Summarise the report in <report> for a manager who has one minute. First sentence: what they have to decide. Then 3 points with the numbers that matter. Then the biggest risk. If the report does not say something, do not fill it in.\n\n<report>\n{{report}}\n</report>" },
  { id: "sort-mail", name: "Sort messages", kind: "Work", text: "Sort each message in <messages> into one of these groups: order, delivery, return, praise, other. Answer as a table with the columns number, group and reason in at most 6 words. If two groups fit, take the one the customer would name first.\n\n<messages>\n{{messages}}\n</messages>" },
  { id: "compare-offers", name: "Compare offers", kind: "Work", text: "Compare the offers in <offers> for {{what I need}}. Answer as a table: one row per offer, with the columns price, what is included, what is missing and notice period. Then one recommendation with the strongest reason against it.\n\n<offers>\n{{offers}}\n</offers>" },
  { id: "interview", name: "Interview practice", kind: "Work", text: "Play an interviewer for the job in <job>. Ask me 6 questions, one at a time: two about my experience, two about the work, one hard one, one about money. After each answer, tell me one thing to keep and one thing to change.\n\n<job>\n{{job advert}}\n</job>" },

  { id: "review-code", name: "Review this code", kind: "Code", text: "Review the code in <code>. Look for bugs, missing error handling and security problems, in this order. For each finding give the line, what goes wrong with an example input, and the smallest fix. Leave style out. If you find nothing, say so in one sentence.\n\n<code>\n{{code}}\n</code>" },
  { id: "tests", name: "Write the tests", kind: "Code", text: "Write unit tests with {{test framework}} for the function in <code>. Cover the normal case, empty input, the limits, and one wrong input. One behaviour per test, named after what it checks. Do not change the function. If it has a bug, say which test shows it.\n\n<code>\n{{code}}\n</code>" },
  { id: "error", name: "What does this error mean?", kind: "Code", text: "I get the error in <error> when I {{what I did}}. Name the most likely cause in one sentence. Then the steps to check it, the cheapest first. If you need to see a file to be sure, say which one.\n\n<error>\n{{error}}\n</error>" },
  { id: "sql", name: "Question to SQL", kind: "Code", text: "Write one {{database}} query that answers this question: {{question}}\n\nUse only the tables in <schema>. Answer with the query, then one sentence on how it counts empty values. If the tables cannot answer the question, say what is missing.\n\n<schema>\n{{schema}}\n</schema>" },
  { id: "commit", name: "Commit message", kind: "Code", text: "Write a commit message for the diff in <diff>. First line: at most 60 characters, starting with a verb. Then at most 3 lines on why the change was needed, not on what the diff already shows. Answer with the message only.\n\n<diff>\n{{diff}}\n</diff>" },

  { id: "meals", name: "Five dinners", kind: "Every day", text: "Plan 5 dinners for {{number}} people. We do not eat {{what we avoid}}. Each takes at most 30 minutes and uses things from a normal shop in {{city}}. Answer as a table with the columns day, dish and main ingredients, then one shopping list sorted by shelf." },
  { id: "decide", name: "Help me decide", kind: "Every day", text: "I have to choose between {{first}} and {{second}}. What matters to me: {{what matters}}. Ask me up to 3 questions, one at a time. Then say which one you would take, the best reason for it, and what would change your mind." },
  { id: "letter", name: "What does this letter want?", kind: "Every day", text: "Explain the official letter in <letter> in plain words. 1. What do they want from me? 2. Until when? 3. What happens if I do nothing? Quote the sentence for each answer. This is to understand it, not legal advice.\n\n<letter>\n{{letter}}\n</letter>" },
  { id: "trip", name: "A day in a city", kind: "Every day", text: "Plan one day in {{city}} for {{who is coming}}. Start at {{time}}, at most 3 places, all by foot or public transport. Give a reason for each place in one sentence and one idea for rain. Tell me which opening hours I should check myself." },
  { id: "gift", name: "Gift ideas", kind: "Every day", text: "Suggest 6 gifts for {{person}}, who likes {{what they like}}. At most {{amount}}. Two to use, two to eat or drink, two to do together. One sentence each on why it fits. No vouchers." },
];
