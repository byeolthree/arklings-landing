import { describe, expect, it } from "vitest";
import { parseYoutubeId } from "@/lib/youtube-id";

const ID = "dQw4w9WgXcQ";
describe("parseYoutubeId", () => {
  it.each([
    [`https://www.youtube.com/watch?v=${ID}`],
    [`https://youtube.com/watch?v=${ID}&t=10s`],
    [`https://m.youtube.com/watch?v=${ID}`],
    [`https://youtu.be/${ID}`],
    [`https://youtu.be/${ID}?si=abc`],
    [`https://www.youtube.com/embed/${ID}`],
    [`https://www.youtube.com/shorts/${ID}`],
    [`https://www.youtube-nocookie.com/embed/${ID}`],
    [ID],
    [`  https://youtu.be/${ID}  `],
  ])("영상 번호를 뽑는다: %s", (input) => expect(parseYoutubeId(input)).toBe(ID));

  it.each([
    [""],
    ["hello"],
    ["https://example.com/watch?v=" + ID],
    ["https://www.youtube.com/watch?v=short"],
    ["https://www.youtube.com/watch"],
    ["javascript:alert(1)"],
    ["ftp://youtu.be/" + ID],
    ["https://evil.com/youtu.be/" + ID],
    ["https://youtube.com.evil.com/watch?v=" + ID],
  ])("거절한다: %s", (input) => expect(parseYoutubeId(input)).toBeNull());
});
