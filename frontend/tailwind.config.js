/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                'anime-orange': '#FF6B00',
                'anime-orange-light': '#FF8533',
                'anime-dark': '#121212',
                'anime-gray': '#1E1E1E',
                'anime-cream': '#FEFDF5',
            }
        },
    },
    plugins: [],
}
