import type { Metadata } from "next";
import PageShell from "@/components/site/PageShell";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPolicy() {
  return (
    <PageShell title="Privacy Policy" intro="How customer information will be handled.">
      <h2>What we collect</h2>
      <p>Replace this content: list the details you collect, such as name, phone number, address and order history.</p>
      <h2>How we use it</h2>
      <p>Replace this content: explain that the details are used to process orders, arrange delivery and answer questions.</p>
      <h2>Sharing and storage</h2>
      <p>Replace this content: say who receives the data (for example a courier) and how long you keep it.</p>
      <h2>Your choices</h2>
      <p>Replace this content: explain how customers can ask to see, correct or delete their information.</p>
      <p>This is placeholder text, not legal advice. Have your final policy reviewed.</p>
    </PageShell>
  );
}
