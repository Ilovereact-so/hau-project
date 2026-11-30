import Footer from "@/components/Footer";
import NavbarContainer from "@/components/NavbarContainer";
import TopInfoBar from "@/components/TopInfoBar";

// Ta sama otoczka co Centrum pomocy: TopInfoBar + navbar w wariancie
// produktowym + stopka, tło `patern` pod białymi kartami.
export default function ContactLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="patern">
      <TopInfoBar />
      <NavbarContainer mode={1} />
      {children}
      <Footer />
    </div>
  );
}
