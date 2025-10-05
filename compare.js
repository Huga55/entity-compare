#!/usr/bin/env node
/* eslint-disable no-console */
const fs = require("fs");
const path = require("path");
const ts = require("typescript");
const IGNORE_ENTITIES = require("./ignoreEntities");
const SEARCH_MAP = require("./searchMap");
const EXPECTED_MISMATCHED_LIST = require("./expectedMismatchedList");

// Значения по умолчанию для запуска без флагов
// Пример:
// const DEFAULT_LIB = "../your-lib/src";
// const DEFAULT_ORIG = ["../project-a/src", "../project-b/src"];
const DEFAULT_LIB = "../im-frontend-sm-develop/libs/react-bi-utils/src";
// const DEFAULT_LIB = "../test-react-bi-utils/src";
const DEFAULT_ORIG = [
  "../im-frontend-sm-float-version/packages/dashboard/src",
  "../im-frontend-sm-float-version/packages/bi-data/src",
  "../im-frontend-sm-float-version/packages/workspaces/src",
];

// Игнорируемые каталоги в исходниках оригиналов (по именам папок)
const IGNORE_ORIG_DIRS = ["_widgets"];

// Карта альтернативных имён для поиска соответствий в оригиналах.
// Ключ: имя сущности из библиотеки
// Значение:
//   - строка => искать только по этой строке (searchBoth=false)
//   - объект { searchName: string, searchBoth?: boolean }
//       searchBoth=true => сперва пытаемся по ключу (имени из библиотеки), затем по searchName
//       searchBoth=false => ищем только по searchName

function parseArgs(argv) {
  const args = {};
  argv.slice(2).forEach((arg) => {
    const [k, v] = arg.split("=");
    const key = k.replace(/^--/, "");

    if (v === undefined) {
      args[key] = true;
    } else {
      args[key] = v;
    }
  });

  return args;
}

function walkFiles(rootDir, exts) {
  const res = [];
  const stack = [rootDir];

  while (stack.length) {
    const dir = stack.pop();

    if (!dir) {
      continue;
    }

    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const full = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        if (entry.name === "node_modules" || entry.name.startsWith(".")) {
          continue;
        }

        stack.push(full);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();

        if (exts.includes(ext)) {
          res.push(full);
        }
      }
    }
  }

  return res;
}

function createSourceFile(filePath) {
  const text = fs.readFileSync(filePath, "utf8");
  const ext = path.extname(filePath).toLowerCase();
  const isTsx = ext === ".tsx" || ext === ".jsx";
  const lang = isTsx ? ts.ScriptTarget.Latest : ts.ScriptTarget.Latest;
  const kind = isTsx ? ts.ScriptKind.TSX : undefined;

  return ts.createSourceFile(filePath, text, lang, true, kind);
}

const DeclKind = {
  Function: "Function",
  Class: "Class",
  Interface: "Interface",
  TypeAlias: "TypeAlias",
  Enum: "Enum",
  Variable: "Variable",
};

function isIdentifier(node) {
  return node && ts.isIdentifier(node);
}

function printNode(node, sourceFile) {
  const printer = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed });

  return printer.printNode(ts.EmitHint.Unspecified, node, sourceFile).trim();
}

function normalizeCode(text) {
  // Уберём лишние пробелы и перевод строки в конце
  return text.replace(/\r\n/g, "\n").trim();
}

function extractEntitiesFromFile(filePath) {
  const sourceFile = createSourceFile(filePath);
  const entities = [];

  function handleVariableStatement(node) {
    const declList = node.declarationList;

    if (!declList || !declList.declarations) {
      return;
    }

    declList.declarations.forEach((decl) => {
      if (isIdentifier(decl.name)) {
        const printed = printNode(decl, sourceFile);
        entities.push({
          name: decl.name.text,
          kind: DeclKind.Variable,
          printed: normalizeCode(printed),
          filePath,
        });
      }
    });
  }

  function visit(node) {
    if (
      ts.isFunctionDeclaration(node) &&
      node.name &&
      node.parent &&
      node.parent.kind === ts.SyntaxKind.SourceFile
    ) {
      entities.push({
        name: node.name.text,
        kind: DeclKind.Function,
        printed: normalizeCode(printNode(node, sourceFile)),
        filePath,
      });
    } else if (
      ts.isClassDeclaration(node) &&
      node.name &&
      node.parent &&
      node.parent.kind === ts.SyntaxKind.SourceFile
    ) {
      entities.push({
        name: node.name.text,
        kind: DeclKind.Class,
        printed: normalizeCode(printNode(node, sourceFile)),
        filePath,
      });
    } else if (
      ts.isInterfaceDeclaration(node) &&
      node.parent &&
      node.parent.kind === ts.SyntaxKind.SourceFile
    ) {
      entities.push({
        name: node.name.text,
        kind: DeclKind.Interface,
        printed: normalizeCode(printNode(node, sourceFile)),
        filePath,
      });
    } else if (
      ts.isTypeAliasDeclaration(node) &&
      node.parent &&
      node.parent.kind === ts.SyntaxKind.SourceFile
    ) {
      entities.push({
        name: node.name.text,
        kind: DeclKind.TypeAlias,
        printed: normalizeCode(printNode(node, sourceFile)),
        filePath,
      });
    } else if (
      ts.isEnumDeclaration(node) &&
      node.parent &&
      node.parent.kind === ts.SyntaxKind.SourceFile
    ) {
      entities.push({
        name: node.name.text,
        kind: DeclKind.Enum,
        printed: normalizeCode(printNode(node, sourceFile)),
        filePath,
      });
    } else if (
      ts.isVariableStatement(node) &&
      node.parent &&
      node.parent.kind === ts.SyntaxKind.SourceFile
    ) {
      handleVariableStatement(node);
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);

  return entities;
}

function buildIndex(dirs) {
  const index = new Map(); // name -> array of entries
  const exts = [".ts", ".tsx", ".js", ".jsx"]; // исключим .d.ts и .svg

  for (const dir of dirs) {
    let files = walkFiles(dir, exts).filter(
      (f) => !f.endsWith(".d.ts") && !f.endsWith(".svg")
    );

    if (Array.isArray(IGNORE_ORIG_DIRS) && IGNORE_ORIG_DIRS.length) {
      files = files.filter((f) => {
        const rel = path.relative(dir, f);
        const segments = rel.split(path.sep);
        return !segments.some((seg) => IGNORE_ORIG_DIRS.includes(seg));
      });
    }

    for (const file of files) {
      try {
        const ents = extractEntitiesFromFile(file);

        for (const ent of ents) {
          if (!index.has(ent.name)) {
            index.set(ent.name, []);
          }

          index.get(ent.name).push(ent);
        }
      } catch (e) {
        console.warn(`WARN: Не удалось разобрать файл ${file}: ${e.message}`);
      }
    }
  }

  return index;
}

function shouldIgnoreEntity(entity) {
  if (!Array.isArray(IGNORE_ENTITIES) || IGNORE_ENTITIES.length === 0) {
    return false;
  }

  const fileBase = path.basename(entity.filePath);

  for (const rule of IGNORE_ENTITIES) {
    if (typeof rule === "string") {
      if (rule === entity.name) return true;
    } else if (rule && typeof rule === "object") {
      if (rule.name === entity.name) {
        if (!rule.libFile) return true;
        if (fileBase === rule.libFile) return true;
      }
    }
  }

  return false;
}

function compareEntities(libDir, originalDirs) {
  const result = {
    matched: [], // { name, kind, libFile, origFile }
    mismatched: [], // { name, kind, libFile, origFile, diff }
    expectedMismatched: [], // { name, kind, libFile, origFile, diff }
    notFound: [], // { name, kind, libFile }
    ignored: [], // { name, kind, libFile }
    stats: { totalLibEntities: 0 },
  };

  const originalsIndex = buildIndex(originalDirs);
  const files = walkFiles(libDir, [".ts", ".tsx", ".js", ".jsx"]).filter(
    (f) => !f.endsWith(".d.ts") && !f.endsWith(".svg")
  );

  for (const file of files) {
    let libEntities = [];

    try {
      libEntities = extractEntitiesFromFile(file);
    } catch (e) {
      console.warn(`WARN: Не удалось разобрать файл ${file}: ${e.message}`);
      continue;
    }

    for (const ent of libEntities) {
      result.stats.totalLibEntities += 1;
      if (shouldIgnoreEntity(ent)) {
        result.ignored.push({
          name: ent.name,
          kind: ent.kind,
          libFile: ent.filePath,
        });
        continue;
      }
      // Поддержка альтернативных имён поиска
      const searchRule = SEARCH_MAP[ent.name];
      let candidateEntities = [];
      if (typeof searchRule === "string") {
        candidateEntities = originalsIndex.get(searchRule) || [];
      } else if (searchRule && typeof searchRule === "object") {
        const { searchName, searchBoth } = searchRule;
        if (searchBoth) {
          candidateEntities = (originalsIndex.get(ent.name) || []).concat(
            originalsIndex.get(searchName) || []
          );
        } else {
          candidateEntities = originalsIndex.get(searchName) || [];
        }
      } else {
        candidateEntities = originalsIndex.get(ent.name) || [];
      }

      const candidates = candidateEntities.filter((c) => c.kind === ent.kind);

      if (!candidates.length) {
        result.notFound.push({
          name: ent.name,
          kind: ent.kind,
          libFile: ent.filePath,
        });
        continue;
      }

      let foundEqual = false;

      for (const cand of candidates) {
        // заменяем название сущности, т.к. его отличие может выдавать mismatched
        const entWithReplacedName = ent.printed.replace(ent.name, cand.name);
        if (
          ent.printed === cand.printed ||
          (searchRule && entWithReplacedName === cand.printed)
        ) {
          result.matched.push({
            name: ent.name,
            kind: ent.kind,
            libFile: ent.filePath,
            origFile: cand.filePath,
          });
          foundEqual = true;
          break;
        }
      }

      if (!foundEqual) {
        // Сформируем краткий diff: покажем первые расхождения по длине и началу
        const best = candidates[0];
        const diff = {
          libSnippet: ent.printed.slice(0, 1000),
          origSnippet: best ? best.printed.slice(0, 1000) : "",
          note: "Коды сущности различаются (показаны первые 1000 символов)",
          candidates: candidates.map((c) => ({ file: c.filePath })),
        };

        const name = ent.name;

        const data = {
          name: ent.name,
          kind: ent.kind,
          libFile: ent.filePath,
          origFile: best ? best.filePath : null,
          diff,
        };

        const expectedMismatched = EXPECTED_MISMATCHED_LIST.find(
          ({ name: expectedMismatchedName }) => expectedMismatchedName === name
        );

        if (expectedMismatched) {
          result.expectedMismatched.push({
            ...data,
            reason: expectedMismatched.reason,
          });
        } else {
          result.mismatched.push(data);
        }
      }
    }
  }

  return result;
}

function main() {
  const args = parseArgs(process.argv);
  const lib =
    args.lib || args.library || args.src || args.libSrc || DEFAULT_LIB;
  const origArg = args.orig || args.originals || args.search || args.origSrc;

  if (!lib && !DEFAULT_LIB) {
    console.error(
      "Не указан путь к библиотеке. Укажите --lib=PATH или заполните DEFAULT_LIB в compare.js"
    );
    process.exit(1);
  }

  const orig =
    origArg || (Array.isArray(DEFAULT_ORIG) ? DEFAULT_ORIG.join(",") : "");

  if (!orig) {
    console.error(
      "Не указаны оригинальные пути. Укажите --orig=PATH1,PATH2 или заполните DEFAULT_ORIG в compare.js"
    );
    process.exit(1);
  }

  const libDir = path.resolve(process.cwd(), lib);
  const origDirs = orig
    .split(",")
    .map((p) => path.resolve(process.cwd(), p.trim()))
    .filter(Boolean);

  const startedAt = Date.now();
  const report = compareEntities(libDir, origDirs);
  const durationMs = Date.now() - startedAt;

  const summary = {
    durationMs,
    totals: {
      libraryEntities: report.stats.totalLibEntities,
      matched: report.matched.length,
      mismatched: report.mismatched.length,
      expectedMismatched: report.expectedMismatched.length,
      notFound: report.notFound.length,
      ignored: report.ignored.length,
    },
  };

  // Создание папки результатов
  const pad2 = (n) => String(n).padStart(2, "0");
  const now = new Date();
  const tsFolder = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(
    now.getDate()
  )}_${pad2(now.getHours())}-${pad2(now.getMinutes())}-${pad2(
    now.getSeconds()
  )}`;
  const resultsRoot = path.join(__dirname, "results");
  const runDir = path.join(resultsRoot, tsFolder);
  fs.mkdirSync(runDir, { recursive: true });

  const matchedPath = path.join(runDir, "matched.txt");
  const mismatchedPath = path.join(runDir, "mismatched.txt");
  const expectedMismatchedPath = path.join(runDir, "expected_mismatched.txt");
  const notFoundPath = path.join(runDir, "not-found.txt");
  const ignoredPath = path.join(runDir, "ignored.txt");
  const summaryPath = path.join(runDir, "summary.json");

  // matched.txt — компактный человекочитаемый
  const matchedLines = report.matched.map(
    (m, i) =>
      `№:${i + 1} name: ${m.name}\nkind: ${m.kind}\nlib: ${m.libFile}\norig: ${
        m.origFile
      }\n---\n`
  );
  fs.writeFileSync(matchedPath, matchedLines.join("\n"), "utf8");

  // mismatched.txt — подробный отчёт
  const mismatchedLines = report.mismatched.map((m, i) => {
    const candidates = (m.diff && m.diff.candidates) || [];
    const candidatesList = candidates.map((c) => `  - ${c.file}`).join("\n");

    return [
      `№:${i + 1}`,
      `name: ${m.name}`,
      `kind: ${m.kind}`,
      `lib: ${m.libFile}`,
      `orig: ${m.origFile || "<не выбран>"}`,
      `note: ${m.diff?.note || "Коды различаются"}`,
      `candidates:`,
      candidatesList || "  - <нет>",
      `libSnippet:\n${m.diff?.libSnippet || ""}`,
      `origSnippet:\n${m.diff?.origSnippet || ""}`,
      "---\n",
    ].join("\n");
  });
  fs.writeFileSync(mismatchedPath, mismatchedLines.join("\n"), "utf8");

  // expected_mismatched.txt — подробный отчёт
  const expectedMismatchedLines = report.expectedMismatched.map((m, i) => {
    const candidates = (m.diff && m.diff.candidates) || [];
    const candidatesList = candidates.map((c) => `  - ${c.file}`).join("\n");

    return [
      `№:${i + 1}`,
      `name: ${m.name}`,
      `kind: ${m.kind}`,
      `reason: ${m.reason}`,
      `lib: ${m.libFile}`,
      `orig: ${m.origFile || "<не выбран>"}`,
      `note: ${m.diff?.note || "Коды различаются"}`,
      `candidates:`,
      candidatesList || "  - <нет>",
      `libSnippet:\n${m.diff?.libSnippet || ""}`,
      `origSnippet:\n${m.diff?.origSnippet || ""}`,
      "---\n",
    ].join("\n");
  });
  fs.writeFileSync(
    expectedMismatchedPath,
    expectedMismatchedLines.join("\n"),
    "utf8"
  );

  // not-found.txt — список отсутствующих
  const notFoundLines = report.notFound.map(
    (n, i) =>
      `№:${i + 1} name: ${n.name}\nkind: ${n.kind}\nlib: ${n.libFile}\n---\n`
  );
  fs.writeFileSync(notFoundPath, notFoundLines.join("\n"), "utf8");

  // ignored.txt — список пропущенных по ignore-листу
  const ignoredLines = report.ignored.map(
    (n, i) =>
      `№:${i + 1} name: ${n.name}\nkind: ${n.kind}\nlib: ${
        n.libFile
      }\nreason: ignored\n---\n`
  );
  fs.writeFileSync(ignoredPath, ignoredLines.join("\n"), "utf8");

  // Сводка в JSON
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2), "utf8");

  console.log(`\nОтчёты сохранены в: ${runDir}`);
  console.log(`matched: ${matchedPath}`);
  console.log(`mismatched: ${mismatchedPath}`);
  console.log(`expectedMismatched: ${expectedMismatchedPath}`);
  console.log(`not-found: ${notFoundPath}`);
  console.log(`ignored: ${ignoredPath}`);
  console.log(`summary: ${summaryPath}`);

  // Ненулевой код возврата, если есть расхождения или не найденные
  if (
    report.mismatched.length ||
    report.expectedMismatched.length ||
    report.notFound.length
  ) {
    process.exitCode = 2;
  }
}

if (require.main === module) {
  main();
}
