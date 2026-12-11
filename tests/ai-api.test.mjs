import {afterEach,beforeEach,it,expect,vi} from "vitest";
import review from "../api/review.mjs";
const text = "Print only after the signed proof arrives.";
function invoke(method="POST", body={text}, authorization="Bearer private-test-code") {
 const res={statusCode:0,setHeader:vi.fn(),status(code){this.statusCode=code;return this},json(data){return {status:this.statusCode,data}}};
 return review({method,body,headers:{authorization}},res);
}
beforeEach(()=>{
 vi.stubEnv("GROQ_API_KEY","mock-provider-key");
 vi.stubEnv("BRIEFREADY_AI_ACCESS_CODE","private-test-code");
 vi.stubGlobal("fetch",vi.fn());
});
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals()});
it("checks availability without sending data or revealing credentials",async()=>{
 expect(await invoke("GET")).toEqual({status:200,data:{enabled:true}});
 vi.stubEnv("GROQ_API_KEY","");
 expect((await invoke()).status).toBe(503);expect(fetch).not.toHaveBeenCalled();
});
it("rejects unauthorized, oversized and unsupported requests before provider calls",async()=>{
 expect((await invoke("POST",{text},"Bearer incorrect")).status).toBe(401);
 expect((await invoke("POST",{text:"a".repeat(10001)})).status).toBe(400);
 expect((await invoke("PUT")).status).toBe(405);expect(fetch).not.toHaveBeenCalled();
});
it("accepts only literal quotes and strips model-supplied decisions",async()=>{
 const output = JSON.stringify({findings:[{category:"done",quote:text,status:"Confirmed"},{category:"budget",quote:"$500"}]});
 fetch.mockResolvedValue(Response.json({choices:[{finish_reason:"stop",message:{content:output}}]}));
 expect(await invoke()).toEqual({status:200,data:{findings:[{category:"done",quote:text}]}});
 const req=JSON.parse(fetch.mock.calls[0][1].body);
 expect(fetch.mock.calls[0][0]).toBe("https://api.groq.com/openai/v1/chat/completions");
 expect(req.response_format.json_schema.strict).toBe(true);
 expect(req.messages[1]).toEqual({role:"user",content:text});
});
it.each([{choices:[{finish_reason:"length"}]}, {choices:[{finish_reason:"stop",message:{refusal:"refused"}}]}])("handles unusable provider output",async data=>{
 fetch.mockResolvedValue(Response.json(data));expect((await invoke()).status).toBe(502);
});
