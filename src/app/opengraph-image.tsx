import { blogOgImage, ogContentType, ogSize } from "@/components/blogOg";
import { audiences } from "@/lib/audience";

export const alt = "Anirudh Chandan — Backend & Systems Engineer";
export const size = ogSize;
export const contentType = ogContentType;

export default function OpengraphImage() {
  return blogOgImage("home", audiences.default.headline, "Backend & Systems Engineer", "Home");
}
