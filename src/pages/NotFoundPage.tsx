import { Link } from 'react-router-dom'
import { Empty } from '../components/common/Empty'
import { usePageMeta } from '../hooks/usePageMeta'
import { ui } from '../utils/constants'

export function NotFoundPage() {
  usePageMeta('Page Not Found')
  return (
    <div className={`${ui.wrap} py-16`}>
      <Empty
        title="This page isn’t available"
        text="The property may have been removed or the link may be out of date."
        action={
          <Link to="/properties" className={ui.primary}>
            Explore properties
          </Link>
        }
      />
    </div>
  )
}

export default NotFoundPage
