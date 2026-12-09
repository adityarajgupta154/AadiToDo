import { execSync } from 'node:child_process';
import vm from 'node:vm';
import { createServer } from 'vite';

const EARLY_WEEK_TOPICS_MIN_12 = new Set([
  'java-variables',
  'java-operators',
  'java-conditionals',
  'java-loops',
  'java-methods',
  'java-arrays',
  'java-strings',
  'java-2d-arrays',
  'java-oop-basics',
  'js-variables',
  'js-types-coercion',
  'js-operators-equality',
  'js-conditionals',
  'js-loops',
  'js-functions',
  'js-array-methods',
  'js-strings',
  'js-objects',
  'js-destructuring-spread',
  'js-dom-events',
  'js-promises',
  'js-json',
]);

function hasJdkCompiler() {
  try {
    execSync('javac -version', { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function normalizeText(s) {
  return String(s).trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeComparableOption(optionText) {
  const trimmed = String(optionText).trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function runJsSnippetInVm(code) {
  const outputs = [];
  const sandbox = {
    console: {
      log: (...args) => {
        outputs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' '));
      },
    },
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    Set,
    Map,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
  };
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { timeout: 500 });
  return outputs.join('\n').trim();
}

async function main() {
  const server = await createServer({
    configFile: false,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
    resolve: {
      alias: {
        '@': new URL('../src', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'),
      },
    },
  });

  try {
    const bank = await server.ssrLoadModule('/src/data/quizBank/index.ts');
    const dsa = await server.ssrLoadModule('/src/data/topicToDsa.ts');
    const { ALL_QUIZ_QUESTIONS, QUIZ_TOPICS, QUIZ_TOPICS_BY_ID } = bank;

    const errors = [];
    const seenIds = new Set();
    const seenQuestions = new Set();
    const countsByTopic = new Map();
    let jsVmVerifiedCount = 0;
    const javaManualReviewIds = [];
    const jdkAvailable = hasJdkCompiler();

    for (const topic of QUIZ_TOPICS) {
      countsByTopic.set(topic.id, 0);
    }

    for (const q of ALL_QUIZ_QUESTIONS) {
      if (!q.id || typeof q.id !== 'string') {
        errors.push(`Question missing valid id: ${JSON.stringify(q)}`);
        continue;
      }
      if (seenIds.has(q.id)) {
        errors.push(`Duplicate question id: ${q.id}`);
      }
      seenIds.add(q.id);

      const topicMeta = QUIZ_TOPICS_BY_ID.get(q.topicId);
      if (!topicMeta) {
        errors.push(`${q.id}: unknown topicId "${q.topicId}"`);
      } else if (topicMeta.language !== q.language) {
        errors.push(`${q.id}: language "${q.language}" does not match topic "${q.topicId}"`);
      }

      if (q.difficulty !== 'easy' && q.difficulty !== 'medium') {
        errors.push(`${q.id}: invalid difficulty "${q.difficulty}"`);
      }
      if (!q.question || q.question.trim().length < 6) {
        errors.push(`${q.id}: question prompt too short`);
      }
      const qKey = `${q.language}:${q.topicId}:${normalizeText(q.question)}:${normalizeText(q.code ?? '')}`;
      if (seenQuestions.has(qKey)) {
        errors.push(`${q.id}: duplicate question wording + code`);
      }
      seenQuestions.add(qKey);

      if (!Array.isArray(q.options) || q.options.length !== 4) {
        errors.push(`${q.id}: must have exactly 4 options`);
      } else {
        const distinctOpts = new Set(q.options.map((opt) => String(opt).replace(/\s+/g, ' ').trim()));
        if (distinctOpts.size !== 4) {
          errors.push(`${q.id}: options are not 4 distinct values`);
        }
        if (q.options.some((opt) => !String(opt).trim())) {
          errors.push(`${q.id}: contains empty option`);
        }
      }

      if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) {
        errors.push(`${q.id}: correctIndex "${q.correctIndex}" out of 0..3`);
      }
      if (!q.explanation || q.explanation.trim().length < 10) {
        errors.push(`${q.id}: explanation missing or too short`);
      }

      if (q.code) {
        const lineCount = q.code.split('\n').length;
        if (lineCount > 10) {
          errors.push(`${q.id}: code snippet has ${lineCount} lines (max 10)`);
        }
      }

      // Execute runnable JS snippets in isolated VM sandbox
      if (q.language === 'javascript' && q.expectedOutput !== undefined) {
        if (!q.code) {
          errors.push(`${q.id}: has expectedOutput without code`);
        } else {
          try {
            const printed = runJsSnippetInVm(q.code);
            const expected = String(q.expectedOutput).trim();
            const markedOption = normalizeComparableOption(q.options[q.correctIndex]);
            if (printed !== expected) {
              errors.push(`${q.id}: VM stdout "${printed}" !== expectedOutput "${expected}"`);
            }
            if (normalizeText(markedOption) !== normalizeText(expected)) {
              errors.push(
                `${q.id}: marked option "${markedOption}" !== expectedOutput "${expected}" (VM printed "${printed}")`
              );
            }
            jsVmVerifiedCount += 1;
          } catch (err) {
            errors.push(`${q.id}: VM execution failed: ${err instanceof Error ? err.message : String(err)}`);
          }
        }
      }

      if (q.language === 'java' && q.code) {
        if (!jdkAvailable) {
          javaManualReviewIds.push(q.id);
        }
      }

      countsByTopic.set(q.topicId, (countsByTopic.get(q.topicId) ?? 0) + 1);
    }

    // Topic minimum counts check & DSA mapping verification
    for (const topic of QUIZ_TOPICS) {
      const count = countsByTopic.get(topic.id) ?? 0;
      const minRequired = EARLY_WEEK_TOPICS_MIN_12.has(topic.id) ? 12 : 8;
      if (count < minRequired) {
        errors.push(`Topic "${topic.id}" has ${count} questions (minimum required: ${minRequired})`);
      }
      const dsaMap = dsa.TOPIC_TO_DSA_MAP[topic.id];
      if (!dsaMap) {
        errors.push(`Topic "${topic.id}" missing entry in TOPIC_TO_DSA_MAP`);
      }
    }

    console.log('=== Quiz Bank Validation Report ===');
    console.log(`Topics: ${QUIZ_TOPICS.length} | Total Questions: ${ALL_QUIZ_QUESTIONS.length}`);
    console.log(`JS VM-verified snippets: ${jsVmVerifiedCount}`);
    console.log(
      `Java JDK available: ${jdkAvailable ? 'yes' : 'no'} | Java code snippets needing manual review: ${javaManualReviewIds.length}`
    );
    for (const topic of QUIZ_TOPICS) {
      const count = countsByTopic.get(topic.id) ?? 0;
      console.log(`  - [${topic.language}] ${topic.id} (${topic.name}): ${count} Qs`);
    }

    if (errors.length > 0) {
      console.error('\nValidation Errors:');
      for (const err of errors) console.error(`  x ${err}`);
      process.exitCode = 1;
      return;
    }

    console.log('\nPASS: All schema, topic count, DSA mapping, and JS VM execution checks succeeded.');
  } finally {
    await server.close();
  }
}

await main();
