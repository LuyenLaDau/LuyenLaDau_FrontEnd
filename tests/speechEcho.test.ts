import { expect, it } from "vitest";
import { stripSpeechEcho } from "../src/utils/speechEcho";

it.each([
  ["Bạn hãy giới thiệu dự án của bạn.", ""],
  ["bạn hãy giới thiệu dự án của bạn", ""],
  ["Bạn hãy giới thiệu dự án của bạn. Tôi đã làm hệ thống kho.", "Tôi đã làm hệ thống kho."],
  ["Vâng", "Vâng"],
  ["Tôi sử dụng transaction để đảm bảo dữ liệu nhất quán.", "Tôi sử dụng transaction để đảm bảo dữ liệu nhất quán."],
])("filters echo without erasing the actual candidate answer: %s", (text, expected) => {
  expect(stripSpeechEcho(text, ["Bạn hãy giới thiệu dự án của bạn."])).toBe(expected);
});
