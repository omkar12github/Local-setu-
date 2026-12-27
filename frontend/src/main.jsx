import {
  ProductWishlistProvider
} from "./context/ProductWishlistContext.jsx";
import React from "react";
import ReactDOM from "react-dom/client";

import { BrowserRouter } from "react-router-dom";

import App from "./app.jsx";
import PageSEO from "./components/PageSEO.jsx";

import { AuthProvider } from "./context/AuthContext.jsx";

import {
    SavedBusinessProvider,
} from "./context/SavedBusinessContext.jsx";


// ==========================================
// GLOBAL CSS
// ==========================================

import "./styles/global.css";
import "./styles/auth.css";


// ==========================================
// APPLICATION ROOT
// ==========================================

ReactDOM.createRoot(
    document.getElementById("root")
).render(

    <React.StrictMode>

        <BrowserRouter>

            <AuthProvider>

                <SavedBusinessProvider>

                    <PageSEO />
                    <ProductWishlistProvider>
                      <App />
                    </ProductWishlistProvider>

                </SavedBusinessProvider>

            </AuthProvider>

        </BrowserRouter>

    </React.StrictMode>

);
