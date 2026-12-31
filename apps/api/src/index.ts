import { Hono } from "hono";
import { cors } from "hono/cors";
const app = new Hono();
app.use("*", cors({origin:process.env.WEB_ORIGIN??"http://localhost:5173",allowHeaders:["Content-Type","Authorization","X-Organization-Id"],allowMethods:["GET","POST","PATCH","DELETE","OPTIONS"],credentials:true}));
app.get("/health",c=>c.json({status:"ok",service:"averon-api",runtime:"bun",timestamp:new Date().toISOString()}));
const api=new Hono();api.get("/",c=>c.json({name:"Averon API",version:"1.0.0",modules:["customers","appointments","quotations","payments","inventory","jobs","approvals","retention"]}));app.route("/api/v1",api);
const port=Number(process.env.PORT??3001);console.log(`Averon API listening on http://localhost:${port}`);export default {port,fetch:app.fetch};