import type { Metadata } from "next"
import { FormRegistro } from "@cen/auth"
import { PaginaCuenta } from "@/components/cuenta/pagina-cuenta"

export const metadata: Metadata = {
  title: "Crear cuenta",
  robots: { index: false },
}

export default function Pagina() {
  return (
    <PaginaCuenta>
      <FormRegistro />
      <p className="mt-6 border-t pt-4 text-sm text-muted-foreground">
        ¿Gestionas un aula de la red? Después de confirmar tu correo, entra a{" "}
        <strong>Mi cuenta</strong> y solicita tu rol: el Centro lo verificará y
        verás la respuesta ahí mismo.
      </p>
    </PaginaCuenta>
  )
}
