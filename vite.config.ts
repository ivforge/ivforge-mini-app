
/*
 * IVFORGE — настройки Vite.
 *
 * Vite отвечает за разработку и сборку приложения.
 * base указывает адрес папки, в которой размещено приложение.
 */

// Подключаем инструменты Vite
import { defineConfig } from "vite";

// Подключаем поддержку React
import react from "@vitejs/plugin-react";

// Экспортируем настройки проекта
export default defineConfig({
  // Путь проекта на GitHub Pages
  // Название должно совпадать с именем репозитория
  base: "/ivforge-mini-app/",

  // Поддержка React и JSX
  plugins: [react()],

  // Настройки локального сервера разработки
  server: {
    host: "0.0.0.0",
    port: 5173
  }
});
