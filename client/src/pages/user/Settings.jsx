import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Brain, KeyRound, Loader2, Lock, Trash2 } from "lucide-react";
import FormField from "../../components/common/FormField.jsx";
import FormAlert from "../../components/common/FormAlert.jsx";
import PasswordChecklist, {
  getPasswordError,
} from "../../components/common/PasswordChecklist.jsx";
import Switch from "../../components/common/Switch.jsx";
import ConfirmDialog from "../../components/common/ConfirmDialog.jsx";
import useAuth from "../../hooks/useAuth.js";
import useToast from "../../hooks/useToast.js";
import { changePassword, deleteAccount, updateProfile } from "../../services/userService.js";
import { getErrorMessage, getFieldErrors } from "../../utils/errors.js";

const emptyPasswordForm = { currentPassword: "", newPassword: "", confirmPassword: "" };

export default function Settings() {
  const { user, updateUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  // Personal memory switch
  const [savingMemory, setSavingMemory] = useState(false);

  // Change password
  const [passwordForm, setPasswordForm] = useState(emptyPasswordForm);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [passwordFormError, setPasswordFormError] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  // Delete account
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteText, setDeleteText] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleMemoryToggle = async (next) => {
    setSavingMemory(true);
    try {
      const data = await updateProfile({ memoryEnabled: next });
      updateUser(data.user);
      toast.success(next ? "Personal memory turned on." : "Personal memory turned off.");
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSavingMemory(false);
    }
  };

  const handlePasswordChange = (event) => {
    const { name, value } = event.target;
    setPasswordForm((current) => ({ ...current, [name]: value }));
    setPasswordErrors((current) => ({ ...current, [name]: "" }));
    setPasswordFormError("");
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();

    const found = {};
    if (!passwordForm.currentPassword) found.currentPassword = "Current password is required";
    const newError = getPasswordError(passwordForm.newPassword);
    if (newError) found.newPassword = newError;
    if (!passwordForm.confirmPassword) found.confirmPassword = "Please confirm your new password";
    else if (passwordForm.confirmPassword !== passwordForm.newPassword) {
      found.confirmPassword = "Passwords do not match";
    }
    setPasswordErrors(found);
    if (Object.keys(found).length > 0) return;

    setSavingPassword(true);
    setPasswordFormError("");

    try {
      await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success("Password updated. Your other devices have been logged out.");
      setPasswordForm(emptyPasswordForm);
    } catch (error) {
      setPasswordErrors(getFieldErrors(error));
      setPasswordFormError(getErrorMessage(error));
    } finally {
      setSavingPassword(false);
    }
  };

  const openDeleteDialog = () => {
    setDeletePassword("");
    setDeleteText("");
    setDeleteError("");
    setDeleteOpen(true);
  };

  const closeDeleteDialog = () => {
    if (!deleting) setDeleteOpen(false);
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setDeleteError("");

    try {
      await deleteAccount(deletePassword);
      toast.success("Your account and data have been deleted.");
      navigate("/", { replace: true });
      updateUser(null);
    } catch (error) {
      setDeleteError(getFieldErrors(error).password || getErrorMessage(error));
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Personal memory */}
      <section className="card p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
              <Brain className="h-5 w-5" />
            </span>
            <div>
              <h3 className="font-semibold text-ink">Personal memory</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                Controls whether the Saved Memories feature (built in Phase 6) can keep
                preferences for you. Nothing is ever saved automatically. You will approve
                each memory and can delete it at any time.
              </p>
            </div>
          </div>
          <Switch
            id="memory-switch"
            label="Allow personal memory"
            checked={user.memoryEnabled}
            onChange={handleMemoryToggle}
            disabled={savingMemory}
          />
        </div>
      </section>

      {/* Change password */}
      <section className="card p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand">
            <KeyRound className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-semibold text-ink">Change password</h3>
            <p className="mt-1 text-sm text-ink-soft">
              After changing it, your other devices are logged out.
            </p>
          </div>
        </div>

        <form onSubmit={handlePasswordSubmit} noValidate className="mt-5 space-y-4">
          <FormAlert message={passwordFormError} />

          <FormField
            id="currentPassword"
            name="currentPassword"
            type="password"
            label="Current password"
            icon={Lock}
            autoComplete="current-password"
            value={passwordForm.currentPassword}
            onChange={handlePasswordChange}
            error={passwordErrors.currentPassword}
            disabled={savingPassword}
          />

          <div>
            <FormField
              id="newPassword"
              name="newPassword"
              type="password"
              label="New password"
              icon={Lock}
              autoComplete="new-password"
              value={passwordForm.newPassword}
              onChange={handlePasswordChange}
              error={passwordErrors.newPassword}
              disabled={savingPassword}
            />
            <PasswordChecklist value={passwordForm.newPassword} />
          </div>

          <FormField
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            label="Confirm new password"
            icon={Lock}
            autoComplete="new-password"
            value={passwordForm.confirmPassword}
            onChange={handlePasswordChange}
            error={passwordErrors.confirmPassword}
            disabled={savingPassword}
          />

          <button type="submit" disabled={savingPassword} className="btn btn-primary">
            {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
            {savingPassword ? "Updating..." : "Update password"}
          </button>
        </form>
      </section>

      {/* Delete account */}
      <section className="card border-rose-500/40 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-500/10 text-rose-500">
            <Trash2 className="h-5 w-5" />
          </span>
          <div>
            <h3 className="font-semibold text-ink">Delete account</h3>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              Permanently deletes your account, conversations and messages. This cannot be
              undone.
            </p>
            <button
              type="button"
              onClick={openDeleteDialog}
              className="btn mt-4 border-rose-500/40 text-rose-500 hover:bg-rose-500/10"
            >
              Delete my account
            </button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={deleteOpen}
        danger
        title="Delete your account?"
        description="All your data will be permanently removed. Enter your password and type DELETE to confirm."
        confirmLabel="Delete account"
        loading={deleting}
        confirmDisabled={!deletePassword || deleteText.trim() !== "DELETE"}
        onConfirm={confirmDelete}
        onCancel={closeDeleteDialog}
      >
        <FormAlert message={deleteError} />
        <FormField
          id="delete-password"
          type="password"
          label="Your password"
          icon={Lock}
          autoComplete="current-password"
          value={deletePassword}
          onChange={(event) => {
            setDeletePassword(event.target.value);
            setDeleteError("");
          }}
          disabled={deleting}
        />
        <FormField
          id="delete-confirm"
          label="Type DELETE to confirm"
          placeholder="DELETE"
          autoComplete="off"
          value={deleteText}
          onChange={(event) => setDeleteText(event.target.value)}
          disabled={deleting}
        />
      </ConfirmDialog>
    </div>
  );
}