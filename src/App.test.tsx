import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App.tsx'

test('muestra el encabezado "Portfolio"', () => {
  render(<App />)

  expect(screen.getByRole('heading', { name: 'Portfolio' })).toBeDefined()
})
