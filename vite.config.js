// Normal builds use the pixel font from npm.
// "npm run build:artifact" makes the version for a Claude artifact (phones!):
// it loads the same font from Google Fonts instead, and uses relative paths.
import { fileURLToPath } from 'node:url';

export default ({ mode }) => {
  if (mode !== 'artifact') return {};
  return {
    base: './',
    resolve: {
      alias: { '@fontsource/press-start-2p': fileURLToPath(new URL('./src/no-font.css', import.meta.url)) },
    },
    plugins: [{
      name: 'google-font',
      transformIndexHtml: (html) => html.replace('</title>', '</title>\n    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=block" />'),
    }],
  };
};
