import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { isMac } from "./platform";

// 반투명 재질은 macOS 창에만 있어서, CSS가 그 밖에서는 바탕을 불투명하게 칠하도록 알려 준다.
document.documentElement.dataset.platform = isMac ? "macos" : "other";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
