
import SeccionContacto from "@/components/BM-components/Contacto/Contacto";
import Servicios from "@/components/BM-components/servicios/Servicios";
import HeroBranch from '@/components/BM-components/HeroSection/Hero'
import AppPromo from '@/components/BM-components/PromocionK/PromocionK'
import PosteateSection from '@/components/BM-components/Posteate/Posteate'
import NosotrosSection from '@/components/BM-components/Nosotros/Nosotros'
import EquipoSection from '@/components/BM-components/Equipo/Equipo'
import SeccionAsesoramiento from "@/components/BM-components/Asesoramiento/Asesoramiento";
import type { Metadata } from "next";
import ProyectosSection from '@/components/BM-components/Proyectos/Proyectos';

export const metadata: Metadata = {
  title: { absolute: 'BM Code Lab — Desarrollo web y consultoría tecnológica' },
  description: 'Desarrollamos soluciones digitales a medida: desarrollo web, apps móviles, integración de IA y consultoría tecnológica para empresas en Chile.',
  alternates: { canonical: 'https://www.bmcodelab.cl' },
};

export default function Home() {
  return (
    <>
      <HeroBranch />
      <Servicios />
      <ProyectosSection/>
      <SeccionAsesoramiento />
      {/* <NosotrosSection /> */}
      <EquipoSection />
      
      <AppPromo />
      {/* <PosteateSection /> */}
      <SeccionContacto />
    </>
  )
}
//G-5VK3L72BE1 id de medicion para google analytics



