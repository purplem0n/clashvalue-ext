import { defineConfig } from 'wxt';

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  manifest: ({ browser }) => ({
    name: 'ClashValue',
    description:
      "Show each Supercell Store offer's gem-equivalent value vs the best gem pack on your account (Chest or Storage of Gems).",
    ...(browser === 'firefox' && {
      browser_specific_settings: {
        gecko: {
          data_collection_permissions: {
            required: ['none'],
          },
        },
      },
    }),
  }),
});
