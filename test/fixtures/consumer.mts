import generate, {
  generateIcons,
  type GenerateIconsOptions,
  type GeneratedIcons,
} from '@jeansoft/cocos-icon-gen';

const all: GeneratedIcons = await generateIcons('logo.png');
if (all.ios?.length !== 20 || !all.mac || !all.win) {
  throw new Error('Expected all platforms by default');
}

const options: GenerateIconsOptions = { outDir: 'desktop', platforms: ['win'] };
const windows = await generate('logo.png', options);
if (!windows.win || windows.ios || windows.mac) throw new Error('Expected only Windows output');
