import { app } from "./app";
import { config } from "./config";
app.listen(config.port, () => console.log(`API em http://localhost:${config.port}`));
