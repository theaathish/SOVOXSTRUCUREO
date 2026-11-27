"use client";

import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { isPartner, roleToOrg } from "@/lib/rbac";
import type {
  ClientRecord,
  Invoice,
  Project,
  TaskItem,
  TeamInvite,
  Ticket,
  TicketMessage,
  UserProfile,
  UserRole,
} from "@/types/platform";

export function usePlatformData(profile: UserProfile | null) {
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [invites, setInvites] = useState<TeamInvite[]>([]);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  const partnerView = isPartner(profile?.role);

  useEffect(() => {
    if (!db || !profile) return;

    const unsubs: Array<() => void> = [];

    const clientsQuery = partnerView
      ? query(collection(db, "clients"), orderBy("createdAt", "desc"))
      : query(collection(db, "clients"), where("email", "==", profile.email));

    unsubs.push(
      onSnapshot(
        clientsQuery,
        (snap) => {
          setClients(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<ClientRecord, "id">),
            }))
          );
        },
        () => {}
      )
    );

    const projectsQuery = partnerView
      ? query(collection(db, "projects"), orderBy("createdAt", "desc"))
      : query(
          collection(db, "projects"),
          where("clientEmail", "==", profile.email)
        );

    unsubs.push(
      onSnapshot(
        projectsQuery,
        (snap) => {
          setProjects(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Project, "id">),
            }))
          );
          setSyncError(null);
        },
        (err) => setSyncError(err.message)
      )
    );

    unsubs.push(
      onSnapshot(
        query(collection(db, "tasks"), orderBy("createdAt", "desc")),
        (snap) => {
          setTasks(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<TaskItem, "id">),
            }))
          );
        },
        () => {}
      )
    );

    const ticketsQuery = partnerView
      ? query(collection(db, "tickets"), orderBy("createdAt", "desc"))
      : query(
          collection(db, "tickets"),
          where("createdByEmail", "==", profile.email)
        );

    unsubs.push(
      onSnapshot(
        ticketsQuery,
        (snap) => {
          setTickets(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Ticket, "id">),
            }))
          );
        },
        () => {}
      )
    );

    const invoicesQuery = partnerView
      ? query(collection(db, "invoices"), orderBy("createdAt", "desc"))
      : query(
          collection(db, "invoices"),
          where("clientEmail", "==", profile.email)
        );

    unsubs.push(
      onSnapshot(
        invoicesQuery,
        (snap) => {
          setInvoices(
            snap.docs.map((d) => ({
              id: d.id,
              ...(d.data() as Omit<Invoice, "id">),
            }))
          );
        },
        () => {}
      )
    );

    if (partnerView) {
      unsubs.push(
        onSnapshot(
          query(collection(db, "users"), orderBy("lastLoginAt", "desc")),
          (snap) => {
            setUsers(snap.docs.map((d) => d.data() as UserProfile));
          },
          () => {}
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, "teamInvites"), orderBy("createdAt", "desc")),
          (snap) => {
            setInvites(
              snap.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Omit<TeamInvite, "id">),
              }))
            );
          },
          () => {}
        )
      );
    }

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [profile, partnerView]);

  // --- CLIENTS CRUD ---
  const createClient = async (
    input: Omit<ClientRecord, "id" | "createdAt" | "updatedAt">
  ) => {
    if (!db) return;
    const now = new Date().toISOString();
    const normalizedEmail = input.email.trim().toLowerCase();

    const ref = await addDoc(collection(db, "clients"), {
      ...input,
      email: normalizedEmail,
      createdAt: now,
      updatedAt: now,
    });

    if (normalizedEmail) {
      try {
        const userSnap = await getDocs(
          query(collection(db, "users"), where("email", "==", normalizedEmail))
        );
        for (const uDoc of userSnap.docs) {
          await updateDoc(doc(db, "users", uDoc.id), {
            approvalStatus: "approved",
            clientId: ref.id,
          });
        }
      } catch {
        // Ignore
      }
    }
  };

  const updateClient = async (
    clientId: string,
    patch: Partial<
      Pick<
        ClientRecord,
        "name" | "company" | "email" | "phone" | "logoUrl" | "quickNote" | "leadOrg"
      >
    >
  ) => {
    if (!db) return;
    const cleanPatch = {
      ...patch,
      ...(patch.email ? { email: patch.email.trim().toLowerCase() } : {}),
      updatedAt: new Date().toISOString(),
    };
    await updateDoc(doc(db, "clients", clientId), cleanPatch);
  };

  const deleteClient = async (clientId: string) => {
    if (!db) return;
    await deleteDoc(doc(db, "clients", clientId));
  };

  // --- PROJECTS CRUD ---
  const createProject = async (input: Omit<Project, "id" | "createdAt">) => {
    if (!db) return;
    const normalizedEmail = input.clientEmail.trim().toLowerCase();
    await addDoc(collection(db, "projects"), {
      ...input,
      clientEmail: normalizedEmail,
      createdAt: new Date().toISOString(),
    });

    if (normalizedEmail) {
      try {
        const userSnap = await getDocs(
          query(collection(db, "users"), where("email", "==", normalizedEmail))
        );
        for (const uDoc of userSnap.docs) {
          await updateDoc(doc(db, "users", uDoc.id), {
            approvalStatus: "approved",
          });
        }
      } catch {
        // Ignore
      }
    }
  };

  const updateProject = async (
    projectId: string,
    patch: Partial<Omit<Project, "id" | "createdAt">>
  ) => {
    if (!db) return;
    const cleanPatch = {
      ...patch,
      ...(patch.clientEmail
        ? { clientEmail: patch.clientEmail.trim().toLowerCase() }
        : {}),
    };
    await updateDoc(doc(db, "projects", projectId), cleanPatch);
  };

  const deleteProject = async (projectId: string) => {
    if (!db) return;
    await deleteDoc(doc(db, "projects", projectId));
  };

  // --- TASKS CRUD ---
  const createTask = async (input: Omit<TaskItem, "id" | "createdAt">) => {
    if (!db) return;
    await addDoc(collection(db, "tasks"), {
      ...input,
      createdAt: new Date().toISOString(),
    });
  };

  const updateTask = async (taskId: string, patch: Partial<TaskItem>) => {
    if (!db) return;
    await updateDoc(doc(db, "tasks", taskId), patch);
  };

  const deleteTask = async (taskId: string) => {
    if (!db) return;
    await deleteDoc(doc(db, "tasks", taskId));
  };

  // --- TICKETS CRUD ---
  const createTicket = async (
    input: Omit<Ticket, "id" | "createdAt">,
    initialBody: string
  ) => {
    if (!db || !profile) return;
    const now = new Date().toISOString();
    const ref = await addDoc(collection(db, "tickets"), {
      ...input,
      createdAt: now,
    });
    if (initialBody.trim()) {
      await addDoc(collection(db, "tickets", ref.id, "messages"), {
        ticketId: ref.id,
        senderName: profile.displayName,
        senderEmail: profile.email,
        senderRole: profile.role,
        visibility: "public",
        body: initialBody.trim(),
        createdAt: now,
      });
    }
  };

  const updateTicket = async (
    ticketId: string,
    patch: Partial<Pick<Ticket, "subject" | "status" | "priority" | "slaHours">>
  ) => {
    if (!db) return;
    await updateDoc(doc(db, "tickets", ticketId), patch);
  };

  const deleteTicket = async (ticketId: string) => {
    if (!db) return;
    await deleteDoc(doc(db, "tickets", ticketId));
  };

  // --- INVOICES CRUD ---
  const createInvoice = async (input: Omit<Invoice, "id" | "createdAt">) => {
    if (!db) return;
    await addDoc(collection(db, "invoices"), {
      ...input,
      clientEmail: input.clientEmail.trim().toLowerCase(),
      createdAt: new Date().toISOString(),
    });
  };

  const updateInvoice = async (
    invoiceId: string,
    patch: Partial<Omit<Invoice, "id" | "createdAt">>
  ) => {
    if (!db) return;
    await updateDoc(doc(db, "invoices", invoiceId), patch);
  };

  const deleteInvoice = async (invoiceId: string) => {
    if (!db) return;
    await deleteDoc(doc(db, "invoices", invoiceId));
  };

  // --- USERS / RBAC ---
  const updateUserRole = async (uid: string, role: UserRole) => {
    if (!db) return;
    await updateDoc(doc(db, "users", uid), {
      role,
      org: roleToOrg(role),
    });
  };

  const approveUser = async (user: UserProfile, role: UserRole = "client") => {
    if (!db || !profile) return;
    const now = new Date().toISOString();
    let clientId = user.clientId || null;

    if (role === "client") {
      const existing = clients.find(
        (c) => c.email.toLowerCase() === user.email.toLowerCase()
      );
      if (existing) {
        clientId = existing.id;
      } else {
        const ref = await addDoc(collection(db, "clients"), {
          name: user.displayName,
          company: user.displayName,
          email: user.email.toLowerCase(),
          phone: "",
          quickNote: "",
          leadOrg: profile.org === "sovo" ? "sovo" : "strucureo",
          createdByEmail: profile.email,
          createdAt: now,
          updatedAt: now,
        });
        clientId = ref.id;
      }
    }

    await updateDoc(doc(db, "users", user.uid), {
      approvalStatus: "approved",
      role,
      org: roleToOrg(role),
      clientId,
    });
  };

  const rejectUser = async (uid: string) => {
    if (!db) return;
    await updateDoc(doc(db, "users", uid), {
      approvalStatus: "rejected",
    });
  };

  const deleteUser = async (uid: string) => {
    if (!db) return;
    await deleteDoc(doc(db, "users", uid));
  };

  // Pre-add a member on any of the 3 sides (SOVO, Strucureo, Client)
  const inviteMember = async (input: {
    name: string;
    email: string;
    role: UserRole;
  }) => {
    if (!db || !profile) return;
    const now = new Date().toISOString();
    const normalizedEmail = input.email.trim().toLowerCase();
    const org = roleToOrg(input.role);

    // Save invite so first login auto-approves with this exact role
    await addDoc(collection(db, "teamInvites"), {
      name: input.name.trim() || normalizedEmail.split("@")[0],
      email: normalizedEmail,
      role: input.role,
      org,
      invitedByEmail: profile.email,
      createdAt: now,
    });

    // If they are being added as a Client and no ClientRecord exists yet, create it
    if (input.role === "client") {
      const exists = clients.some(
        (c) => c.email.toLowerCase() === normalizedEmail
      );
      if (!exists) {
        await addDoc(collection(db, "clients"), {
          name: input.name.trim() || normalizedEmail.split("@")[0],
          company: input.name.trim() || normalizedEmail.split("@")[0],
          email: normalizedEmail,
          phone: "",
          quickNote: "",
          leadOrg: profile.org === "sovo" ? "sovo" : "strucureo",
          createdByEmail: profile.email,
          createdAt: now,
          updatedAt: now,
        });
      }
    }

    // If this email already signed up earlier, upgrade/approve them immediately
    try {
      const userSnap = await getDocs(
        query(collection(db, "users"), where("email", "==", normalizedEmail))
      );
      for (const uDoc of userSnap.docs) {
        await updateDoc(doc(db, "users", uDoc.id), {
          role: input.role,
          org,
          approvalStatus: "approved",
        });
      }
    } catch {
      // Ignore
    }
  };

  const deleteInvite = async (inviteId: string) => {
    if (!db) return;
    await deleteDoc(doc(db, "teamInvites", inviteId));
  };

  const seedStarterWorkspace = async () => {
    if (!db || !profile) return;
    setSeeding(true);
    try {
      const now = new Date().toISOString();
      const clientRef = doc(collection(db, "clients"));
      await setDoc(clientRef, {
        name: "Ananya Verma",
        company: "Aurelia Studio",
        email: "client@aurelia.in",
        phone: "+91 98401 22490",
        quickNote: "SOVO creative lead · Strucureo tech & AMC.",
        leadOrg: "sovo",
        createdByEmail: profile.email,
        createdAt: now,
        updatedAt: now,
      });

      const projRef = doc(collection(db, "projects"));
      await setDoc(projRef, {
        clientId: clientRef.id,
        name: "Aurelia Commerce",
        clientName: "Aurelia Studio",
        clientEmail: "client@aurelia.in",
        leadOrg: "sovo",
        status: "active",
        progress: 72,
        stagingUrl: "https://www.strucureo.com",
        amcPlan: "Concierge",
        amcRenewalDate: "2027-06-01",
        uptimeStatus: "operational",
        sslDaysLeft: 84,
        createdAt: now,
      });

      await addDoc(collection(db, "tasks"), {
        projectId: projRef.id,
        projectName: "Aurelia Commerce",
        title: "PDP motion & lookbook transitions",
        status: "review",
        assigneeOrg: "sovo",
        priority: "high",
        dueDate: "2026-12-04",
        clientSignOff: false,
        createdAt: now,
      });

      await addDoc(collection(db, "tasks"), {
        projectId: projRef.id,
        projectName: "Aurelia Commerce",
        title: "Edge caching & Firebase sync",
        status: "in_progress",
        assigneeOrg: "strucureo",
        priority: "high",
        dueDate: "2026-12-06",
        clientSignOff: false,
        createdAt: now,
      });

      const ticketRef = await addDoc(collection(db, "tickets"), {
        projectId: projRef.id,
        projectName: "Aurelia Commerce",
        clientEmail: "client@aurelia.in",
        subject: "Safari mobile checkout bar alignment",
        status: "in_progress",
        priority: "high",
        slaHours: 4,
        createdByEmail: "client@aurelia.in",
        createdByName: "Aurelia Studio",
        createdByRole: "client",
        createdAt: now,
      });

      await addDoc(collection(db, "tickets", ticketRef.id, "messages"), {
        ticketId: ticketRef.id,
        senderName: "Aurelia Studio",
        senderEmail: "client@aurelia.in",
        senderRole: "client",
        visibility: "public",
        body: "Bottom bar overlaps slightly on iPhone Safari when scrolling.",
        createdAt: now,
      });

      await addDoc(collection(db, "invoices"), {
        invoiceNumber: "SS-2026-001",
        projectId: projRef.id,
        projectName: "Aurelia Commerce",
        clientName: "Aurelia Studio",
        clientEmail: "client@aurelia.in",
        title: "Milestone 2 — Storefront Build",
        amount: 185000,
        paidAmount: 0,
        currency: "INR",
        status: "issued",
        dueDate: "2026-12-10",
        bankDetails: {
          accountName: "SOVO Collective LLP",
          accountNumber: "50200084910234",
          ifsc: "HDFC0001289",
          bankName: "HDFC Bank, Chennai",
          upiId: "sovo.studio@hdfcbank",
        },
        sovoSplitPercent: 45,
        strucureoSplitPercent: 55,
        partnerSettlementStatus: "pending",
        createdAt: now,
      });
    } finally {
      setSeeding(false);
    }
  };

  return {
    clients,
    projects,
    tasks,
    tickets,
    invoices,
    users,
    invites,
    syncError,
    seeding,
    createClient,
    updateClient,
    deleteClient,
    createProject,
    updateProject,
    deleteProject,
    createTask,
    updateTask,
    deleteTask,
    createTicket,
    updateTicket,
    deleteTicket,
    createInvoice,
    updateInvoice,
    deleteInvoice,
    updateUserRole,
    approveUser,
    rejectUser,
    deleteUser,
    inviteMember,
    deleteInvite,
    seedStarterWorkspace,
  };
}

export function useTicketMessages(
  ticketId: string | null,
  canReadInternal: boolean
) {
  const [messages, setMessages] = useState<TicketMessage[]>([]);

  useEffect(() => {
    if (!db || !ticketId) {
      setMessages([]);
      return;
    }

    const q = canReadInternal
      ? query(
          collection(db, "tickets", ticketId, "messages"),
          orderBy("createdAt", "asc")
        )
      : query(
          collection(db, "tickets", ticketId, "messages"),
          where("visibility", "==", "public"),
          orderBy("createdAt", "asc")
        );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setMessages(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<TicketMessage, "id">),
          }))
        );
      },
      () => {}
    );

    return () => unsub();
  }, [ticketId, canReadInternal]);

  const sendMessage = async (
    ticketIdTarget: string,
    profile: UserProfile,
    body: string,
    visibility: "public" | "internal"
  ) => {
    if (!db || !body.trim()) return;
    await addDoc(collection(db, "tickets", ticketIdTarget, "messages"), {
      ticketId: ticketIdTarget,
      senderName: profile.displayName,
      senderEmail: profile.email,
      senderRole: profile.role,
      visibility: canReadInternal ? visibility : "public",
      body: body.trim(),
      createdAt: new Date().toISOString(),
    });
  };

  return { messages, sendMessage };
}
