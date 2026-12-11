import {expect, it} from "vitest";
import {verifiedSuggestions, withSuggestions} from "../src/lib/aiReview";
import {analyze} from "../src/lib/analyze";
import {generateBrief} from "../src/lib/generateBrief";

it("keeps a quoted exclusion unresolved even when the model calls it confirmed", () => {
 const text = "For phase one, leave membership outside the scope.";
 const [item] = verifiedSuggestions(text,[{category:"features",quote:text,status:"Confirmed",value:"Build membership"}]);
 expect(item.status).toBe("Unclear");
 expect(item.value).toBeUndefined();
 const brief = generateBrief(withSuggestions(analyze(text),[item]));
 expect(brief).toContain("Features: To be confirmed");
 expect(brief).not.toContain("Build membership");
});
it("drops invented, duplicate, ambiguous and malformed candidates",()=>{
 const text = "Friday. Friday. Delivery requires signed proof.";
 const valid = {category:"done",quote:"Delivery requires signed proof."};
 expect(verifiedSuggestions(text,[valid,valid,{category:"deadline",quote:"Friday"},null,{category:"tech",quote:"AWS"},{category:"__proto__",quote:"Friday"}])).toHaveLength(1);
});
it("includes only the verified source value after a reviewer confirms",()=>{
 const text = "Release follows the signed proof.";
 const [item] = verifiedSuggestions(text,[{category:"done",quote:text}]);
 const result = withSuggestions(analyze(text),[{...item,status:"Confirmed",value:item.quote}]);
 expect(result.items.filter(i=>i.category==="done")).toHaveLength(1);
 expect(generateBrief(result)).toContain('Definition of done: '+text+' [Source: "'+text+'"]');
 expect(withSuggestions(analyze("Different request"),[item]).items.some(i=>i.id===item.id)).toBe(false);
});
