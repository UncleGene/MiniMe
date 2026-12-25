class ItemsController < ApplicationController
  before_action :set_item, only: %i[show reserve]

  def index
    @items = Item.includes(:supplier).by_sku
  end

  def show
  end

  def reserve
    amount = Integer(params.require(:amount), 10)
    @item.reserve!(amount)
    redirect_to @item, notice: "Reserved #{amount} units."
  rescue ArgumentError
    redirect_to @item, alert: "Enter a positive whole number of units."
  rescue Item::OutOfStock
    redirect_to @item, alert: "Not enough stock."
  end

  private

  def set_item
    # Links use the SKU, which staff can read off the shelf label.
    @item = Item.find_by(sku: params[:id])
  end
end
