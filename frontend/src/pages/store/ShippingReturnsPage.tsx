import { LegalDocument, LegalSection } from './LegalDocument'

export function ShippingReturnsPage() {
  return (
    <LegalDocument title="Shipping, cancellation, and returns">
      <LegalSection title="WhatsApp confirmation">
        <p>
          Every order is delivered only after you confirm it on WhatsApp. After you place the order, we message the
          phone number from checkout on WhatsApp from +91 86172 17871. Please use a number that has WhatsApp, and reply
          there to confirm the bag, the address, and the delivery. We do not deliver an order that has not been
          confirmed on WhatsApp.
        </p>
      </LegalSection>
      <LegalSection title="Where we deliver">
        <p>
          After that confirmation, we deliver to the address you agreed on WhatsApp. Give a complete address and the
          correct PIN code in the chat.
        </p>
      </LegalSection>
      <LegalSection title="Shipping charge">
        <p>
          A flat shipping charge is added at checkout and shown before you pay. It is part of the order total. Packing
          and delivery start only after the WhatsApp confirmation.
        </p>
      </LegalSection>
      <LegalSection title="Cancellation">
        <p>
          You can cancel on WhatsApp (+91 86172 17871) or by email at snehapaul995@gmail.com before the order is
          delivered. Send your order number. Once an order is marked delivered, it can no longer be cancelled from our
          side.
        </p>
        <p>
          Cash on delivery that has not been collected needs no refund. If you paid online and we cancel before
          delivery, we mark the payment for refund and arrange the refund to you.
        </p>
      </LegalSection>
      <LegalSection title="Damaged or wrong item">
        <p>
          If the bag arrives damaged, or it is not the item you confirmed, message us on WhatsApp within two days of
          delivery. Send your order number and a photo of the bag. We will replace it or refund the order.
        </p>
      </LegalSection>
      <LegalSection title="Change of mind">
        <p>
          If you want to return an unused bag after delivery, message us on WhatsApp within two days. We accept that
          return when the bag is unused, with its tags, and in the condition we sent it. Tell us on WhatsApp before you
          send anything back. We will share the return address there.
        </p>
      </LegalSection>
      <LegalSection title="Complaints">
        <p>
          For a complaint about an order, message Sneha on WhatsApp at +91 86172 17871, or email
          snehapaul995@gmail.com. The shop address is Mahestala, Kolkata 700141. We will acknowledge the complaint
          within two working days and aim to close it within 30 days.
        </p>
      </LegalSection>
    </LegalDocument>
  )
}
