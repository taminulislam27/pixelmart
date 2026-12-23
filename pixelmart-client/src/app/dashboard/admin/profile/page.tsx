import ProfileForm from "@/components/dashboard/ProfileForm";

export default function AdminProfilePage() {
  return (
    <div>
      <h1 className="section-title">Admin Profile</h1>
      <p className="section-sub mt-2">Your administrator account details. Role and status stay protected.</p>
      <div className="mt-6">
        <ProfileForm />
      </div>
    </div>
  );
}
