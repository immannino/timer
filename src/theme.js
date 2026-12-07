// Imported first by every page so the saved theme is applied before first paint.
import { loadSettings, applyTheme } from './settings.js';

applyTheme(loadSettings());
