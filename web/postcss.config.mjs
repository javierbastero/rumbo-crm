// Solo lo usa la compilación con webpack (la de Netlify). En desarrollo, Turbopack usa
// la regla de next.config.ts con @tailwindcss/turbopack.
const config = {
  plugins: { "@tailwindcss/postcss": {} },
};

export default config;
