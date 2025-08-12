"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const scrapRoutes_js_1 = __importDefault(require("./routes/scrapRoutes.js")); // ajuste o caminho conforme necessário
const indicesRoutes_js_1 = __importDefault(require("./routes/indicesRoutes.js")); // ajuste o caminho conforme necessário
const dotenv_1 = __importDefault(require("dotenv"));
const cnisRoutes_js_1 = __importDefault(require("./routes/cnisRoutes.js"));
const adminRoutes_js_1 = __importDefault(require("./routes/adminRoutes.js"));
const calculoParcelasRoutes_js_1 = __importDefault(require("./routes/calculoParcelasRoutes.js"));
dotenv_1.default.config({ path: '../.env' });
const app = (0, express_1.default)();
const port = process.env.PORT || 3000;
app.use(express_1.default.json());
app.set('trust proxy', true);
// Use o router
app.use('/api', scrapRoutes_js_1.default);
app.use('/api', indicesRoutes_js_1.default);
app.use('/api', cnisRoutes_js_1.default);
app.use('/api', adminRoutes_js_1.default);
app.use('/api', calculoParcelasRoutes_js_1.default);
app.listen(port, () => {
    console.log(`Servidor rodando na porta ${port}`);
});
