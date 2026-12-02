import { useSearchParams } from 'react-router-dom'
import { BellRing, Link2, ShieldCheck, UserCog } from 'lucide-react'
import Administrators from '../Administrators/Administrators'
import TelegramNotifications from '../Notifications/TelegramNotifications'
import LoginDetails from '../LoginDetails/LoginDetails';
import DemoUrl from '../DemoUrl/DemoUrl';
import { PageHeader } from '../ui/Card'
import Tabs from '../ui/Tabs'

const TABS = [
  { value: 'profile', label: 'Login details', icon: UserCog },
  { value: 'admins', label: 'Administrators', icon: ShieldCheck },
  { value: 'notifications', label: 'Notifications', icon: BellRing },
  { value: 'demo', label: 'Demo M3U URL', icon: Link2 },
]

export default function Settings() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.some((t) => t.value === params.get('tab')) ? params.get('tab') : 'profile'

  return (
    <>
      <PageHeader title="Account & admins" description="Your sign-in details, the administrator accounts and app-wide defaults." />
      <div className="mb-4">
        <Tabs label="Settings sections" tabs={TABS} value={tab} onChange={(value) => setParams({ tab: value })} />
      </div>
      <div className="max-w-2xl">
        {tab === 'profile' && <LoginDetails />}
        {tab === 'admins' && <Administrators />}
        {tab === 'notifications' && <TelegramNotifications />}
        {tab === 'demo' && <DemoUrl />}
      </div>
    </>
  )
}
