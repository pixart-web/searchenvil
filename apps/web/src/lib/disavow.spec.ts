import { expect, it } from "vitest";
import { disavowFile } from "./disavow";

it("exports validated URLs and domains, retains comments and removes duplicates", () => {
  expect(
    disavowFile(
      "# Reviewed\r\ndomain:Bücher.example\nhttps://backlinks.example/a?q=1#anchor\nhttps://backlinks.example/a?q=1",
    ),
  ).toEqual({
    entries: 2,
    text: "# Reviewed\ndomain:xn--bcher-kva.example\nhttps://backlinks.example/a?q=1\n",
  });
  expect(() => disavowFile("domain:example.org/blog")).toThrow("Line 1");
  expect(() => disavowFile("https://user:secret@example.org")).toThrow("Line 1");
});
