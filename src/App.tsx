import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import { AuthProvider } from './context/AuthContext'
import { FavoritesProvider } from './context/FavoritesContext'
import { Layout } from './components/layout/Layout'
import { AppRoutes } from './routes/AppRoutes'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <FavoritesProvider>
          <Layout>
            <AppRoutes />
          </Layout>
          <Toaster position="bottom-right" richColors closeButton />
        </FavoritesProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
