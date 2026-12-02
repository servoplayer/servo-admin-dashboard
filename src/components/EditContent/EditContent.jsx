import { useSearchParams } from 'react-router-dom'
import { Cookie, HelpCircle, ReceiptText, ScrollText, ShieldCheck } from 'lucide-react'
import Faqs from '../Faqs/Faqs';
import TermsCondition from '../TermsCondition/TermsCondition';
import PrivacyPolicy from '../PrivacyPolicy/PrivacyPolicy';
import RichPageEditor from './RichPageEditor'
import { PageHeader } from '../ui/Card'
import Tabs from '../ui/Tabs'

const TABS = [
  { value: 'faqs', label: 'FAQs', icon: HelpCircle },
  { value: 'terms', label: 'Terms & conditions', icon: ScrollText },
  { value: 'privacy', label: 'Privacy policy', icon: ShieldCheck },
  { value: 'cookies', label: 'Cookie policy', icon: Cookie },
  { value: 'refund', label: 'Refund policy', icon: ReceiptText },
]

export default function EditContent() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'faqs'

  return (
    <>
      <PageHeader
        title="Website & app content"
        description="FAQs and legal pages shown on servoplayer.com. A legal page appears in the website footer once it has content."
      />
      <div className="mb-4">
        <Tabs label="Content sections" tabs={TABS} value={tab} onChange={(value) => setParams({ tab: value })} />
      </div>
      {tab === 'faqs' && <Faqs />}
      {tab === 'terms' && <TermsCondition />}
      {tab === 'privacy' && <PrivacyPolicy />}
      {tab === 'cookies' && (
        <RichPageEditor key="cookies" page="Cookie_Policy" title="Cookie policy" description="Shown at servoplayer.com/cookies." icon={Cookie} />
      )}
      {tab === 'refund' && (
        <RichPageEditor key="refund" page="Refund_Policy" title="Refund policy" description="Shown at servoplayer.com/refundPolicy." icon={ReceiptText} />
      )}
    </>
  )
}
