
"use client";

import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import styles from "./page.module.css";

type Role = {
  id: string;
  name: string;
  permissions: string[];
};

type Permission = {
  id: string;
  name: string;
};

export default function RolePage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [filterPermission, setFilterPermission] = useState("all");

  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const [roleName, setRoleName] = useState("");
  const [selectedPermissions, setSelectedPermissions] =
    useState<string[]>([]);
  const [permissionName, setPermissionName] = useState("");

  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Role | null>(null);
  const [deleteMode, setDeleteMode] = useState<"role" | "permission">(
    "role"
  );
  const [deletePermissionId, setDeletePermissionId] = useState("");

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // =========================
  // FETCH DATABASE
  // =========================

  async function fetchData() {
    setLoading(true);

    const [roleResult, permissionResult, relationResult] =
      await Promise.all([
        supabase.from("roles").select("*").order("name"),
        supabase.from("permissions").select("*").order("name"),
        supabase.from("role_permissions").select("*"),
      ]);

    if (
      roleResult.error ||
      permissionResult.error ||
      relationResult.error
    ) {
      setError(
        roleResult.error?.message ||
          permissionResult.error?.message ||
          relationResult.error?.message ||
          "Gagal mengambil data"
      );
      setLoading(false);
      return;
    }

    const permissionData = permissionResult.data || [];
    const relationData = relationResult.data || [];

    const roleData: Role[] = (roleResult.data || []).map((role) => {
      const permissionIds = relationData
        .filter((item) => item.role_id === role.id)
        .map((item) => item.permission_id);

      const permissionNames = permissionData
        .filter((permission) => permissionIds.includes(permission.id))
        .map((permission) => permission.name);

      return {
        id: role.id,
        name: role.name,
        permissions: permissionNames,
      };
    });

    setRoles(roleData);
    setPermissions(permissionData);
    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, []);

  // =========================
  // SEARCH + FILTER
  // =========================

  const filteredRoles = useMemo(() => {
    return roles.filter((role) => {
      const matchesSearch = role.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesPermission =
        filterPermission === "all" ||
        role.permissions.includes(filterPermission);

      return matchesSearch && matchesPermission;
    });
  }, [roles, search, filterPermission]);

  function highlightText(text: string) {
    if (!search.trim()) return text;

    const index = text.toLowerCase().indexOf(search.toLowerCase());

    if (index === -1) return text;

    return (
      <>
        {text.slice(0, index)}
        <span className={styles.highlight}>
          {text.slice(index, index + search.length)}
        </span>
        {text.slice(index + search.length)}
      </>
    );
  }

  // =========================
  // ADD ROLE
  // =========================

  function openAddRole() {
    setEditingRole(null);
    setRoleName("");
    setSelectedPermissions([]);
    setShowRoleModal(true);
  }

  function openEditRole(role: Role) {
    setEditingRole(role);
    setRoleName(role.name);
    setSelectedPermissions(
      permissions
        .filter((permission) =>
          role.permissions.includes(permission.name)
        )
        .map((permission) => permission.id)
    );
    setShowRoleModal(true);
  }

  function togglePermission(id: string) {
    setSelectedPermissions((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id]
    );
  }

  async function saveRole() {
    setError("");
    setMessage("");

    if (!roleName.trim()) {
      setError("Nama role wajib diisi.");
      return;
    }

    let roleId = editingRole?.id;

    if (editingRole) {
      const { error } = await supabase
        .from("roles")
        .update({ name: roleName.trim() })
        .eq("id", editingRole.id);

      if (error) {
        setError(error.message);
        return;
      }
    } else {
      const { data, error } = await supabase
        .from("roles")
        .insert({ name: roleName.trim() })
        .select()
        .single();

      if (error) {
        setError(error.message);
        return;
      }

      roleId = data.id;
    }

    if (!roleId) return;

    // Hapus relasi permission sebelumnya
    const { error: deleteError } = await supabase
      .from("role_permissions")
      .delete()
      .eq("role_id", roleId);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    // Simpan permission yang dipilih
    if (selectedPermissions.length > 0) {
      const rows = selectedPermissions.map((permissionId) => ({
        role_id: roleId,
        permission_id: permissionId,
      }));

      const { error: insertError } = await supabase
        .from("role_permissions")
        .insert(rows);

      if (insertError) {
        setError(insertError.message);
        return;
      }
    }

    setShowRoleModal(false);
    setMessage("Role berhasil disimpan.");
    await fetchData();
  }

  // =========================
  // ADD PERMISSION
  // =========================

  async function savePermission() {
    setError("");
    setMessage("");

    if (!permissionName.trim()) {
      setError("Nama hak akses wajib diisi.");
      return;
    }

    const { error } = await supabase
      .from("permissions")
      .insert({ name: permissionName.trim() });

    if (error) {
      setError(error.message);
      return;
    }

    setPermissionName("");
    setMessage("Hak akses berhasil ditambahkan.");
    await fetchData();
  }

  // =========================
  // DELETE
  // =========================

  function openDeleteRole(role: Role) {
    setDeleteTarget(role);
    setDeleteMode("role");
    setShowDeleteModal(true);
  }

  async function deleteRole() {
    if (!deleteTarget) return;

    const { error } = await supabase
      .from("roles")
      .delete()
      .eq("id", deleteTarget.id);

    if (error) {
      setError(error.message);
      return;
    }

    setShowDeleteModal(false);
    setMessage("Role berhasil dihapus.");
    await fetchData();
  }

  function openDeletePermission(role: Role) {
    setDeleteTarget(role);
    setDeletePermissionId("");
    setDeleteMode("permission");
    setShowDeleteModal(true);
  }

  async function deletePermission() {
    if (!deleteTarget || !deletePermissionId) {
      setError("Pilih hak akses yang ingin dihapus.");
      return;
    }

    const permission = permissions.find(
      (item) => item.id === deletePermissionId
    );

    if (!permission) return;

    // Hapus hanya relasi permission dari role tersebut
    const { error: relationError } = await supabase
      .from("role_permissions")
      .delete()
      .eq("role_id", deleteTarget.id)
      .eq("permission_id", permission.id);

    if (relationError) {
      setError(relationError.message);
      return;
    }

    // Hapus permission dari daftar global
    const { error: permissionError } = await supabase
      .from("permissions")
      .delete()
      .eq("id", permission.id);

    if (permissionError) {
      setError(permissionError.message);
      return;
    }

    setShowDeleteModal(false);
    setMessage("Hak akses berhasil dihapus.");
    await fetchData();
  }

  // =========================
  // UI
  // =========================

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1>Peran & Hak Akses</h1>
          <p>Kelola peran pengguna dan hak akses sistem.</p>
        </div>

        <button
          className={styles.primaryButton}
          onClick={openAddRole}
        >
          + Tambah Role
        </button>
      </div>

      {message && <div className={styles.success}>{message}</div>}
      {error && <div className={styles.error}>{error}</div>}

      <div className={styles.toolbar}>
        <input
          className={styles.search}
          placeholder="Cari nama role..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          className={styles.filter}
          value={filterPermission}
          onChange={(e) => setFilterPermission(e.target.value)}
        >
          <option value="all">Semua Hak Akses</option>
          {permissions.map((permission) => (
            <option key={permission.id} value={permission.name}>
              {permission.name}
            </option>
          ))}
        </select>

        <button
          className={styles.secondaryButton}
          onClick={() => {
            setShowPermissionModal(true);
            setError("");
          }}
        >
          Kelola Hak Akses
        </button>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>No</th>
              <th>Nama Role</th>
              <th>Hak Akses</th>
              <th>Aksi</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className={styles.empty}>
                  Memuat data...
                </td>
              </tr>
            ) : filteredRoles.length === 0 ? (
              <tr>
                <td colSpan={4} className={styles.empty}>
                  Tidak ada role yang sesuai.
                </td>
              </tr>
            ) : (
              filteredRoles.map((role, index) => (
                <tr key={role.id}>
                  <td>{index + 1}</td>

                  <td className={styles.roleName}>
                    {highlightText(role.name)}
                  </td>

                  <td>
                    <div className={styles.permissionList}>
                      {role.permissions.length === 0 ? (
                        <span className={styles.noPermission}>
                          Belum ada hak akses
                        </span>
                      ) : (
                        role.permissions.map((permission) => (
                          <span
                            className={styles.permissionBadge}
                            key={permission}
                          >
                            {permission}
                          </span>
                        ))
                      )}
                    </div>
                  </td>

                  <td>
                    <div className={styles.actions}>
                      <button
                        className={styles.editButton}
                        onClick={() => openEditRole(role)}
                      >
                        Edit
                      </button>

                      <button
                        className={styles.deleteButton}
                        onClick={() => openDeleteRole(role)}
                      >
                        Hapus
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* MODAL ROLE */}
      {showRoleModal && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <h2>{editingRole ? "Edit Role" : "Tambah Role"}</h2>

            <label>Nama Role</label>
            <input
              value={roleName}
              onChange={(e) => setRoleName(e.target.value)}
              placeholder="Masukkan nama role"
            />

            <label>Hak Akses</label>
            <div className={styles.permissionCheckboxes}>
              {permissions.map((permission) => (
                <label
                  className={styles.checkboxItem}
                  key={permission.id}
                >
                  <input
                    type="checkbox"
                    checked={selectedPermissions.includes(permission.id)}
                    onChange={() => togglePermission(permission.id)}
                  />
                  {permission.name}
                </label>
              ))}
            </div>

            <div className={styles.modalActions}>
              <button
                className={styles.secondaryButton}
                onClick={() => setShowRoleModal(false)}
              >
                Batal
              </button>
              <button className={styles.primaryButton} onClick={saveRole}>
                Simpan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL KELOLA HAK AKSES */}
      {showPermissionModal && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <h2>Kelola Hak Akses</h2>

            <div className={styles.permissionForm}>
              <input
                value={permissionName}
                onChange={(e) => setPermissionName(e.target.value)}
                placeholder="Masukkan nama hak akses"
              />
              <button
                className={styles.primaryButton}
                onClick={savePermission}
              >
                Simpan
              </button>
            </div>

            <div className={styles.permissionManagementList}>
              {permissions.map((permission) => (
                <div
                  className={styles.permissionManagementItem}
                  key={permission.id}
                >
                  <span>{permission.name}</span>
                  <button
                    className={styles.deleteButton}
                    onClick={() => {
                      setDeleteTarget(null);
                      setDeletePermissionId(permission.id);
                      setDeleteMode("permission");
                      setShowPermissionModal(false);
                      setShowDeleteModal(true);
                    }}
                  >
                    Hapus
                  </button>
                </div>
              ))}
            </div>

            <div className={styles.modalActions}>
              <button
                className={styles.secondaryButton}
                onClick={() => setShowPermissionModal(false)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL HAPUS */}
      {showDeleteModal && (
        <div className={styles.overlay}>
          <div className={styles.modal}>
            <h2>Konfirmasi Hapus</h2>

            {deleteTarget && deleteMode === "role" ? (
              <>
                <p>
                  Pilih tindakan untuk role{" "}
                  <strong>{deleteTarget.name}</strong>.
                </p>

                <div className={styles.deleteOptions}>
                  <button
                    className={styles.deleteButton}
                    onClick={deleteRole}
                  >
                    Hapus Role
                  </button>

                  <button
                    className={styles.deleteButton}
                    onClick={() => {
                      setShowDeleteModal(false);
                      openDeletePermission(deleteTarget);
                    }}
                  >
                    Hapus Hak Akses
                  </button>
                </div>
              </>
            ) : (
              <>
                <p>
                  Pilih hak akses yang ingin dihapus.
                </p>

                <select
                  className={styles.filter}
                  value={deletePermissionId}
                  onChange={(e) => setDeletePermissionId(e.target.value)}
                >
                  <option value="">Pilih Hak Akses</option>
                  {permissions
                    .filter((permission) =>
                      deleteTarget
                        ? deleteTarget.permissions.includes(permission.name)
                        : true
                    )
                    .map((permission) => (
                      <option key={permission.id} value={permission.id}>
                        {permission.name}
                      </option>
                    ))}
                </select>

                <button
                  className={styles.deleteButton}
                  onClick={async () => {
                    if (deleteTarget) {
                      await deletePermission();
                    } else if (deletePermissionId) {
                      const { error } = await supabase
                        .from("permissions")
                        .delete()
                        .eq("id", deletePermissionId);

                      if (error) {
                        setError(error.message);
                        return;
                      }

                      setShowDeleteModal(false);
                      setMessage("Hak akses berhasil dihapus.");
                      await fetchData();
                    }
                  }}
                >
                  Hapus Hak Akses
                </button>
              </>
            )}

            <div className={styles.modalActions}>
              <button
                className={styles.secondaryButton}
                onClick={() => setShowDeleteModal(false)}
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
