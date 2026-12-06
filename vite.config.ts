
/*
 * IVFORGE — настройки Vite.
 *
 * Vite отвечает за запуск приложения во время разработки
 * и подготовку готовой версии для публикации.
 */

// Подключаем функцию настройки Vite
import { defineConfig } from "vite";

// Подключаем поддержку React
import react from "@vitejs/plugin-react";

// Экспортируем настройки проекта
export default defineConfig({
  // Включаем поддержку React и JSX
  plugins: [react()],

  // Настройки локального сервера разработки
  server: {
    host: "0.0.0.0",
    port: 5173
  }
});
