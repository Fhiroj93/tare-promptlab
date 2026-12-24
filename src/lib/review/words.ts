/** The word lists behind the English rules, in one place so that they are easy to extend. */

const NUMBER = "(?:\\d[\\d,.]*|one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|fifty|a hundred|a single|half a)";
const UNIT =
  "(?:words?|sentences?|lines?|paragraphs?|bullets?|bullet points?|points?|steps?|items?|ideas?|titles?|rows?|columns?|pages?|characters?|tokens?|minutes?|seconds?|examples?|options?|questions?|sections?|names?|tips?|reasons?|slides?|stanzas?|verses?|tweets?|posts?|headlines?|days?|weeks?|parts?|versions?|recipes?|facts?|topics?|slogans?|suggestions?|variations?|exercises?|keywords?|hashtags?|emails?|books?|things?|differences?|arguments?|risks?|meals?|chapters?|scenes?)";

/** "three warm sentences", "at most 120 words" */
export const MEASURE = new RegExp(`\\b${NUMBER}(?:[\\s-]+(?!and\\b|or\\b)[a-z]+){0,2}[\\s-]+${UNIT}\\b`, "i");

export const FORMAT =
  /\b(?:table|json|csv|yaml|xml|html|markdown|bullets?|bullet(?:ed)? (?:list|points)|numbered|step[- ]by[- ]step|checklist|one line|one word|single word|only the|only with|nothing else|yes or no|true or false|format(?:ted)?|structure[d]?|template|outline|timetable|schedule|diagram|regex|regular expression|sql|query)\b/i;

/** Things with a size everyone knows. Nobody has to be told how long a haiku is. */
export const SMALL_FORM =
  /\b(?:e-?mails?|letter|note|message|text message|poem|haiku|limerick|sonnet|song|lyrics|joke|riddle|tweet|caption|slogan|tagline|title|headline|subject line|function|script|class|component|code|program|python|javascript|typescript|java|rust|bash|css|macro|formula|unit tests?|commit message|name|names|recipe|quiz|toast)\b/i;
export const LONG_FORM = /\b(?:blog ?posts?|articles?|essays?|reports?|stor(?:y|ies)|speech(?:es)?|guides?|newsletters?|tutorials?|white ?papers?|documentation|biograph(?:y|ies)|presentation|video script|product descriptions?|cover letter|proposal)\b/i;

/** Tasks with an open end. Translating, fixing or calculating has only one result, so nothing is missing there. */
export const OPEN = /\b(?:write|draft|create|generate|explain|summari[sz]e|describe|compare|analy[sz]e|review|brainstorm|suggest|recommend|propose|research|tell me about|give me|prepare|i need|i want)\b/i;
export const WRITING = /\b(?:write|draft|create|generate|explain|describe|prepare|compose|i need|i want)\b/i;
/** What a text for readers is called. */
export const FOR_READERS = /\b(?:blog ?posts?|articles?|essays?|reports?|speech(?:es)?|guides?|newsletters?|tutorials?|posts?|adverts?|ads?|copy|descriptions?|e-?mails?|letters?|messages?|announcements?|presentations?|introductions?|instructions|explanations?|cover letter|proposal|documentation)\b/i;
export const NO_READER = /\b(?:poem|haiku|limerick|sonnet|song|lyrics|joke|riddle|function|script|class|component|code|program|python|javascript|typescript|java|rust|bash|css|macro|formula|tests?|sql|query|regex)\b/i;

export const AUDIENCE =
  /\b(?:for|to|at|with)\s+(?:my|our|the|a|an|your|his|her|their|all|any|every|people|someone|somebody|everyone|beginners?|kids|children|students?|adults|parents|teachers?|engineers|developers?|programmers?|managers?|customers?|readers?|experts?|newcomers|tourists|travell?ers|users|clients?|colleagues?|non|busy|young|old|older|new|first-time|small|local|high|primary|secondary)\b|\b(?:for|to)\s+\[|\baudience\b|\breaders?\b|\bi am an?\b|\bi'm an?\b|\byears?[- ]olds?\b|\blike i(?:'m| am)\b|\bas if\b|\bin (?:simple|plain|easy) (?:words|english|language|terms)\b|\b(?:people|someone|somebody|readers) who\b|\b(?:dear|landlord|boss|neighbou?r|teacher|grandmother|recruiter)\b/i;

/** Words of praise. They sound like a wish and measure nothing. */
export const PRAISE = /\b(?:(?:really|very|super|truly|extremely|so) )?(good|great|nice|awesome|amazing|perfect|best|excellent|beautiful|interesting|engaging|compelling|catchy|creative|high[- ]quality|cool|impressive|better|unique|effective|powerful|stunning|outstanding)\b/gi;
/** The same words where they mean something else. */
export const NOT_PRAISE =
  /^(?:good (?:morning|afternoon|evening|night|luck|bye|friday|news|or bad|and bad|faith)|best (?:man|friends?|wishes|regards|sellers?|before|practices?|time|way|case)|great (?:britain|wall|depression|war|grand\w*|barrier)|nice (?:to|meeting|weather)|better (?:than|understand|off)|cool (?:down|water|place)|interesting (?:facts?|fact))/i;

export const SOME =
  /\b(some|a few|several|many|a couple of|various|a bunch of|multiple|lots of|a lot of)\s+(?:(?!of\b|the\b)[a-z-]+\s+){0,2}?(ideas|titles|examples|options|points|questions|names|suggestions|tips|posts|headlines|variations|versions|reasons|steps|slogans|topics|sentences|paragraphs|facts|recipes|exercises|keywords|hashtags|emails|tweets|books|words|lines|articles|arguments|images|prompts)\b/gi;

export const SHORT = /\b(?:short|brief|concise|quick)\b/i;
export const LONG = /\b(?:long|detailed|in[- ]depth|lengthy|comprehensive|thorough|extensive|exhaustive)\b/i;
/** "long-term", "a creative brief", "short circuit": not about length. */
export const NOT_LENGTH = /\b(?:long|short|quick)[- ](?:term|range|distance|circuit|haired|sort|sighted|time|ago|lived)\b|\b(?:creative|design|project) brief\b|\bhow long\b|\bas long as\b/i;

/** Pairs that cannot both be true. */
export const CLASHES: [RegExp, RegExp][] = [
  [/\b(?:short|brief|concise)\b/i, /\b(?:detailed|in[- ]depth|comprehensive|thorough|exhaustive|lengthy|long)\b/i],
  [/\b(?:formal|serious)\b/i, /\b(?:casual|informal|funny|playful|humorous)\b/i],
  [/\b(?:simple|simply|beginner)\b/i, /\b(?:technical detail|expert[- ]level|academic)\b/i],
  [/\b(?:only|just)\s+(?:the\s+)?json\b|\bjson only\b/i, /\b(?:explain (?:your|why|how|the)|with (?:an )?explanation|reasoning)\b/i],
];

/** Verbs that work on a text you already have. */
export const ON_MATERIAL =
  /\b(?:summari[sz]e|translate|rewrite|rephrase|paraphrase|improve|fix|correct|edit|proofread|shorten|simplify|review|analy[sz]e|extract|classify|debug|refactor|explain|convert|check|label|tag|categori[sz]e|critique|grade|expand|continue|complete|finish|format|reply to|respond to|answer)\b/i;
export const POINTS_AT =
  /\b(?:this|these|my|our|the following|the attached|the above)\s+(?:[a-z]+\s+)?(text|e-?mail|article|code|paragraph|document|review|letter|message|file|essay|story|report|transcript|notes|résumé|resume|cv|data|table|function|script|query|sentence|contract|error|bug|post|poem|recipe|feedback|conversation|log|draft)s?\b|\b(?:the )?(text|e-?mail|article|code|paragraph|document|review|letter|message|data|sentence)s?\s+(?:below|above|attached)\b/i;

export const POLITE: RegExp[] = [
  /^\s*(?:hi|hello|hey|good (?:morning|afternoon|evening))(?: there| chatgpt| claude| gemini)?[!,. ]+/i,
  /\bi was wondering if you could\s+/gi,
  /\b(?:could|can|would|will) you (?:please |kindly )?(?=[a-z])/gi,
  /\bi would like you to\s+/gi,
  /\bif (?:it is |it's )?possible,?\s*/gi,
  /\b(?:please|kindly),?\s+/gi,
  /,?\s*please(?=[.!?]|$)/gi,
  /\s*(?:many )?(?:thanks|thank you)(?: so much| very much| in advance)*[.!\s]*$/i,
];
