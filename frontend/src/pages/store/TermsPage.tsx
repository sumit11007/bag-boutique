import { Link } from 'react-router-dom'
import { LegalDocument, LegalSection } from './LegalDocument'

export function TermsPage() {
  return (
    <LegalDocument title="Terms and conditions">
      <LegalSection title="The shop">
        <p>
          These terms apply to orders and use of snehaboutiq.in, run by Sneha&apos;s Bag Boutique, Mahestala, Kolkata
          700141. Contact us at +91 86172 17871 or snehapaul995@gmail.com.
        </p>
      </LegalSection>
      <LegalSection title="Orders">
        <p>
          A product page is an invitation to order. The contract starts when we accept your order and show you an order
          number. We may refuse or cancel an order if an item is out of stock, the price was shown by mistake, or we
          cannot deliver to the address.
        </p>
        <p>
          You must give a name, a WhatsApp number, and a delivery address. Every order is delivered only after you
          confirm it on WhatsApp with us at +91 86172 17871. If there is no WhatsApp confirmation, the order is not
          delivered. An account is optional.
        </p>
      </LegalSection>
      <LegalSection title="Prices">
        <p>
          Prices are in Indian rupees. A shipping charge is added at checkout and shown before you place the order. The
          total on the checkout page is the amount you agree to pay.
        </p>
      </LegalSection>
      <LegalSection title="Payment">
        <p>
          Cash on delivery is collected when the order arrives. If you choose pay online, the order is recorded as paid
          at checkout. Keep your order number for any question about payment.
        </p>
      </LegalSection>
      <LegalSection title="Delivery, cancellation, and returns">
        <p>
          Delivery, cancellation, damaged items, and refunds are described in the{' '}
          <Link to="/shipping-returns" className="font-semibold text-boutique-maroon underline">
            shipping and returns
          </Link>{' '}
          policy, which is part of these terms.
        </p>
      </LegalSection>
      <LegalSection title="Your account">
        <p>
          If you register, you are responsible for the activity under your login. Do not use the site to place false
          orders or to interfere with the shop.
        </p>
      </LegalSection>
      <LegalSection title="Copyright">
        <p>
          © Sneha 2026. The site text, layout, product photos, and the name Sneha&apos;s Bag Boutique belong to the
          boutique. You may not copy them for another shop or website without written permission. You may share a
          product link.
        </p>
      </LegalSection>
      <LegalSection title="Liability">
        <p>
          Bags are described as accurately as we can. Colour on your screen can differ slightly from the piece you
          receive. Delivery waits on your WhatsApp confirmation. We are not liable for delay when that confirmation is
          late, or when the number on the order does not receive WhatsApp. Nothing in these terms removes a right you
          have under Indian consumer law.
        </p>
      </LegalSection>
      <LegalSection title="Changes">
        <p>
          We may update these terms. The date at the top of this page is the current version. An order already placed
          stays on the terms that applied at checkout.
        </p>
      </LegalSection>
    </LegalDocument>
  )
}
