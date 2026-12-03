const fs = require("fs");
const path = require("path");
const parser = require("@babel/parser");

function scan(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".expo", ".git", "backend"].includes(item.name)) continue;
    const file = path.join(dir, item.name);

    if (item.isDirectory()) {
      scan(file);
      continue;
    }

    if (!/\.(js|jsx)$/.test(item.name)) continue;

    try {
      const source = fs.readFileSync(file, "utf8");
      const ast = parser.parse(source, { sourceType: "unambiguous", plugins: ["jsx"] });
      const lines = source.split(/\r?\n/);

      function walk(node) {
        if (!node || typeof node !== "object") return;

        if (node.type === "JSXExpressionContainer") {
          const e = node.expression;
          if (e.type === "LogicalExpression" && e.operator === "&&") {
            console.log(path.relative(process.cwd(), file) + ":" + node.loc.start.line + " | " + lines[node.loc.start.line - 1].trim());
          }
        }

        for (const key of Object.keys(node)) {
          if (["loc", "start", "end"].includes(key)) continue;
          const value = node[key];
          if (Array.isArray(value)) value.forEach(walk);
          else if (value && typeof value === "object") walk(value);
        }
      }

      walk(ast);
    } catch {}
  }
}

scan("src");
