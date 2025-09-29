import { Routes, Route } from 'react-router-dom'

import { Layout } from '@/components/layout/Layout'
import { HomePage } from '@/pages/HomePage'
import { PromptPage } from '@/pages/PromptPage'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/prompt/:id" element={<PromptPage />} />
        <Route path="/folder/:id" element={<HomePage />} />
      </Routes>
    </Layout>
  )
}

export default App