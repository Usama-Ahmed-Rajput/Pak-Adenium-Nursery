import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { getAllProductsAdmin, saveProduct, deleteProduct } from "@/lib/db";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const products = await getAllProductsAdmin();
  return NextResponse.json({ products });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    if (!body.name || !String(body.name).trim() || body.price === undefined || body.price === null) {
      return NextResponse.json({ error: "Product name and price are required" }, { status: 400 });
    }

    const priceNum = Number(body.price);
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      return NextResponse.json({ error: "Regular price must be greater than 0 PKR" }, { status: 400 });
    }

    if (body.sale_price !== undefined && body.sale_price !== null && body.sale_price !== "") {
      const saleNum = Number(body.sale_price);
      if (!Number.isFinite(saleNum) || saleNum <= 0 || saleNum >= priceNum) {
        return NextResponse.json(
          { error: "Sale price must be greater than 0 and strictly less than regular price" },
          { status: 400 }
        );
      }
    }

    if (body.stock_quantity !== undefined && Number(body.stock_quantity) < 0) {
      return NextResponse.json({ error: "Stock quantity cannot be negative" }, { status: 400 });
    }

    const saved = await saveProduct(body);

    // Refresh Next.js cache so changes immediately appear across storefront and admin
    try {
      revalidatePath("/", "layout");
      revalidatePath("/shop");
      revalidatePath(`/shop/${saved.slug}`);
      revalidatePath("/admin/products");
      revalidatePath("/admin/inventory");
      revalidatePath("/admin");
    } catch (revErr) {
      console.warn("Revalidation warning:", revErr);
    }

    return NextResponse.json({ success: true, product: saved });
  } catch (error: unknown) {
    console.error("Save product error:", error);
    const status = (error as { status?: number })?.status;
    if (status === 409 && error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    return NextResponse.json({ error: "Failed to save product" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Product ID required" }, { status: 400 });
  }

  const deleted = await deleteProduct(id);
  if (!deleted) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  try {
    revalidatePath("/", "layout");
    revalidatePath("/shop");
    revalidatePath("/admin/products");
    revalidatePath("/admin/inventory");
    revalidatePath("/admin");
  } catch (revErr) {
    console.warn("Revalidation warning:", revErr);
  }

  return NextResponse.json({ success: true });
}

