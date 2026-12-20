import {expect,test} from "@playwright/test";
test("preview does not expose admin route or APIs",async({request})=>{
 expect((await request.get("/en/admin")).status()).toBe(404);
 const res=await request.post("/api/admin",{headers:{origin:"http://127.0.0.1:3100"},data:{operation:"read",section:"overview",page:0,query:"",anchor:null}});
 expect(res.status()).toBe(503);expect(res.headers()["cache-control"]).toContain("no-store");
});
