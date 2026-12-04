/* eslint-disable import-x/no-relative-packages */
import angularStrict from '../index.js';

export default [
  ...angularStrict,
  { files: ['components/**/*.ts'], rules: { 'import-x/no-unused-modules': 'off' } }, // a lone fixture: no app around it imports the component
];
