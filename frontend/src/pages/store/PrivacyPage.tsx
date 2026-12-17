import { LegalDocument, LegalSection } from './LegalDocument'

export function PrivacyPage() {
  return (
    <LegalDocument title="Privacy policy">
      <LegalSection title="Who holds your information">
        <p>
          Sneha&apos;s Bag Boutique, Mahestala, Kolkata 700141, collects the details below when you use snehaboutiq.in.
          Questions and requests go to snehapaul995@gmail.com or +91 86172 17871.
        </p>
      </LegalSection>
      <LegalSection title="What we collect">
        <p>
          When you check out, we store your name, phone number, delivery address, and email if you provide one. The
          phone number is used to confirm the order on WhatsApp.
        </p>
        <p>If you create an account, we also store your login name and a protected password.</p>
        <p>Your cart is kept in this browser so it is still there when you come back. It is not a separate account.</p>
        <p>We do not ask you to upload photos. Product pictures are added by the shop.</p>
      </LegalSection>
      <LegalSection title="Why we use it">
        <p>
          We use these details to take the order, confirm it with you on WhatsApp, deliver it after that confirmation,
          and keep a record of the sale. We do not sell your details to advertisers.
        </p>
      </LegalSection>
      <LegalSection title="Who else sees it">
        <p>
          Order details stay with the shop. We message you on WhatsApp to confirm delivery. The shop&apos;s host stores
          the order on the server that runs this website. Product photos are stored with our image host so they can be
          shown on the shop.
        </p>
      </LegalSection>
      <LegalSection title="How long we keep it">
        <p>
          Order records are kept for as long as we need them for delivery, support, and our accounts. You can ask us to
          delete an account you created. We may keep an order record where we need it for a sale that already happened.
        </p>
      </LegalSection>
      <LegalSection title="Your requests">
        <p>
          Write to snehapaul995@gmail.com to ask what we hold about you, to correct it, or to close your account. We
          will reply within two working days.
        </p>
      </LegalSection>
    </LegalDocument>
  )
}
