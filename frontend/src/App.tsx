import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import HeroPage   from '@/components/Pages/HeroPage'
import LoginPage  from '@/components/Pages/LoginPage'
import AppLayout  from '@/components/Layout/AppLayout'
import '@/styles/globals.css'

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          style: {
            background: '#1a1a26',
            color: '#f8f8ff',
            border: '1px solid rgba(139,92,246,.35)',
            borderRadius: 12,
            fontSize: 13,
            fontFamily: 'Inter, sans-serif',
          },
          duration: 2800,
        }}
      />
      <Routes>
        <Route path="/"      element={<HeroPage />}   />
        <Route path="/login" element={<LoginPage />}  />
        <Route path="/app/*" element={<AppLayout />}  />
        <Route path="*"      element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
