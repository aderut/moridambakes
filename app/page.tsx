import Hero from "@/app/components/Hero";
import AboutSplit from "@/app/components/AboutSplit";
import BlogPreview from "@/app/components/BlogPreview";
import HomeMenu from "@/app/components/HomeMenu";
import Reviews from "@/app/components/Reviews";
import Footer from "@/app/components/Footer";
import ServicesGrid from "@/app/components/ServicesGrid";
import SalePopup from "@/app/components/SalePopup";
import NewsletterSignup from "@/app/components/NewsletterSignup";
import CakeGallery from "@/app/components/CakeGallery";


// Built ahead of time and refreshed every 30 seconds, so the page opens instantly
export const revalidate = 30;

export default function Home() {
    return (
        <>
            <main>
                <SalePopup />
                <Hero />
                <HomeMenu />
                <AboutSplit/>
                <CakeGallery/>
                <ServicesGrid/>
                <Reviews/>
                <BlogPreview/>
                <NewsletterSignup/>

            </main>

        </>
    );
}
