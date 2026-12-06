
/* 
 * IVFORGE Mini App
 * Главная точка запуска приложения.
 * Здесь React подключается к HTML-элементу с id="root".
 */

import React from "react";
import ReactDOM from "react-dom/client";

// Главный компонент приложения
import App from "./App";

// Подключаем глобальные стили приложения
import "./style.css";

// Находим элемент root в index.html и запускаем приложение
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
