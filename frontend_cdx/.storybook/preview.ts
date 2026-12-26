import { definePreview } from '@storybook/react-vite';
import { initialize, mswLoader } from 'msw-storybook-addon';
import '../src/styles.css';

initialize({ onUnhandledRequest: 'bypass' });

export default definePreview({
  addons: [],
  loaders: [mswLoader],
  parameters: {
    layout: 'padded',
  },
});
