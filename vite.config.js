// Normal builds use the pixel font from npm.
// "npm run build:artifact" makes the version for a Claude artifact (phones!):
// it loads the same font from Google Fonts instead, and uses relative paths.
import { fileURLToPath } from 'node:url';

// VERSION = when the game was built (shown in the MENU, so you can check the phone has the newest one)
const now = new Date();
const two = (n) => String(n).padStart(2, '0');
const VERSION = `${two(now.getMonth() + 1)}${two(now.getDate())}-${two(now.getHours())}${two(now.getMinutes())}`;
const define = { __VERSION__: JSON.stringify(VERSION) };

export default ({ mode }) => {
  if (mode !== 'artifact') return { define };
  return {
    define,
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
