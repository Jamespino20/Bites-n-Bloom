import { redirect } from "next/navigation";

// The site boots straight into the 3D tour. The classic landing lives at /home.
export default function Root() {
  redirect("/tour");
}
