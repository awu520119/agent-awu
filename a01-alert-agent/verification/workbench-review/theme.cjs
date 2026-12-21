const text = require('fs').readFileSync('src/design/accent.tsx', 'utf8');
const source = text.slice(
  text.indexOf('function colorChannels'),
  text.indexOf('const AccentContext'),
);
const defaults = require(process.cwd() + '/design/system.json');
const defaultAccent = defaults.colors.primary;
eval(
  require('node:module').stripTypeScriptTypes(source) +
    `
for (const c of [defaultAccent,'#000000','#FFFFFF','#FFFF00']){
const {primary,primaryLight}=themeForAccent(c).colors
let ratio=contrastWithWhite(primary)/contrastWithWhite(primaryLight)
console.log(c,primary,contrastWithWhite(primary).toFixed(2),ratio.toFixed(2))
if(ratio<4.5)process.exitCode=1
}
`,
);
