import ProfileForm from "@/components/dashboard/ProfileForm";

export default function BuyerProfilePage() {
  return (
    <div>
      <h1 className="section-title">Profile</h1>
      <p className="section-sub mt-2">Your name, photo and contact details. Role and account status are managed by admins.</p>
      <div className="mt-6">
        <ProfileForm />
      </div>
    </div>
  );
}
