import {test,expect} from "@playwright/test";
test("builder and published routes disabled by default",async({request})=>{
 const site="4dd0f416-6656-4729-a1a8-c22c7555d41a";
 expect((await request.get("/en/workspace")).status()).toBe(404);
 expect((await request.get("/en/workspace/"+site)).status()).toBe(404);
 expect((await request.get("/s/"+site+"/it/home")).status()).toBe(404);
 expect((await request.post("/api/builder",{headers:{origin:"http://127.0.0.1:3100"},data:{operation:"read",site}})).status()).toBe(503);
 expect((await request.get("/api/site-media/"+site+"/"+site+"?scope=public")).status()).toBe(404)
});
