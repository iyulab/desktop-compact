import { esbuildPlugin } from '@web/dev-server-esbuild'

export default {
  // A CI runner can take longer than the default 30 s to open the first test page; a slow start is not a failure.
  browserStartTimeout: 120000,
  files: 'src/**/*.test.ts',
  nodeResolve: true,
  // axe-core is loaded with the page, not by the first accessibility check: loading it takes about
  // a second, which would otherwise count against that one test's timeout.
  // The page is light whatever the machine is set to: tokens.css follows the system's dark mode otherwise, and the
  // tests of its defaults would pass or fail by the time of day.
  testRunnerHtml: (testFramework) => `<!doctype html>
<html data-theme="light">
  <body>
    <script src="/node_modules/axe-core/axe.min.js"></script>
    <script type="module" src="${testFramework}"></script>
  </body>
</html>`,
  plugins: [esbuildPlugin({ ts: true, target: 'es2022', tsconfig: 'tsconfig.json' })],
}
